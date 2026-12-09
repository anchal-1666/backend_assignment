import Attempt from '../models/Attempt.js';
import Question from '../models/Question.js';

const getTestConfig = () => {
  const durationMinutes = Number(process.env.TEST_DURATION_MINUTES) || 10;
  const questionsPerTest = Number(process.env.QUESTIONS_PER_TEST) || 10;
  return { durationMinutes, questionsPerTest };
};

const serializeStudentQuestion = (q) => ({
  _id: q._id.toString(),
  questionText: q.questionText,
  options: q.options,
  category: q.category || 'General',
});

const mapToPlainAnswers = (answersMap) => {
  const obj = {};
  if (!answersMap) return obj;
  if (answersMap instanceof Map) {
    for (const [key, val] of answersMap.entries()) {
      obj[key] = val;
    }
  } else if (typeof answersMap === 'object') {
    for (const [key, val] of Object.entries(answersMap)) {
      obj[key] = val;
    }
  }
  return obj;
};

const serializeActiveAttempt = async (attempt) => {
  const docs = await Question.find({ _id: { $in: attempt.questions } })
    .select('questionText options category')
    .lean();

  const byId = new Map(docs.map((doc) => [doc._id.toString(), doc]));
  const orderedQuestions = attempt.questions
    .map((qId) => byId.get(qId.toString()))
    .filter(Boolean)
    .map(serializeStudentQuestion);

  return {
    _id: attempt._id,
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    totalQuestions: attempt.totalQuestions,
    questions: orderedQuestions,
    answers: mapToPlainAnswers(attempt.answers),
  };
};

const finalizeAttempt = async ({ attemptId, userId, incomingAnswers = null }) => {
  const attempt = await Attempt.findOne({ _id: attemptId, user: userId });
  if (!attempt) {
    return { status: 404, error: 'Test attempt not found.' };
  }

  if (attempt.status === 'submitted') {
    return {
      status: 409,
      error: 'This test has already been submitted and cannot be submitted twice.',
    };
  }

  const questionDocs = await Question.find({ _id: { $in: attempt.questions } })
    .select('+correctOptionIndex')
    .lean();
  const questionById = new Map(questionDocs.map((q) => [q._id.toString(), q]));

  const mergedAnswers = mapToPlainAnswers(attempt.answers);
  const now = new Date();
  const isWithinGraceWindow = now.getTime() <= attempt.expiresAt.getTime() + 5000;

  if (incomingAnswers && typeof incomingAnswers === 'object' && isWithinGraceWindow) {
    const validIds = new Set(attempt.questions.map((id) => id.toString()));
    for (const [qId, optIdx] of Object.entries(incomingAnswers)) {
      const parsed = Number(optIdx);
      if (validIds.has(qId) && Number.isInteger(parsed) && parsed >= 0 && parsed <= 3) {
        mergedAnswers[qId] = parsed;
      }
    }
  }

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  const resultDetails = [];

  for (const qIdObj of attempt.questions) {
    const qId = qIdObj.toString();
    const question = questionById.get(qId);
    if (!question) continue;

    const hasAnswer = Object.prototype.hasOwnProperty.call(mergedAnswers, qId);
    const selectedOptionIndex = hasAnswer ? mergedAnswers[qId] : null;
    const isCorrect =
      selectedOptionIndex !== null && selectedOptionIndex === question.correctOptionIndex;

    if (selectedOptionIndex === null) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }

    resultDetails.push({
      question: question._id,
      questionText: question.questionText,
      options: question.options,
      selectedOptionIndex,
      correctOptionIndex: question.correctOptionIndex,
      isCorrect,
    });
  }

  const effectiveSubmittedAt =
    now.getTime() > attempt.expiresAt.getTime() ? attempt.expiresAt : now;
  const maxDurationSeconds = Math.max(
    1,
    Math.round((attempt.expiresAt.getTime() - attempt.startedAt.getTime()) / 1000)
  );
  const rawSeconds = Math.round(
    (effectiveSubmittedAt.getTime() - attempt.startedAt.getTime()) / 1000
  );
  const timeTakenSeconds = Math.min(maxDurationSeconds, Math.max(0, rawSeconds));

  const updated = await Attempt.findOneAndUpdate(
    { _id: attempt._id, user: userId, status: 'in_progress' },
    {
      $set: {
        answers: mergedAnswers,
        status: 'submitted',
        submittedAt: effectiveSubmittedAt,
        score: correctCount,
        correctCount,
        wrongCount,
        unansweredCount,
        timeTakenSeconds,
        resultDetails,
      },
    },
    { new: true }
  );

  if (!updated) {
    return {
      status: 409,
      error: 'This test has already been submitted and cannot be submitted twice.',
    };
  }

  return { status: 200, attempt: updated };
};

const formatResultPayload = (attempt) => ({
  _id: attempt._id,
  status: attempt.status,
  score: attempt.score,
  totalQuestions: attempt.totalQuestions,
  correctCount: attempt.correctCount,
  wrongCount: attempt.wrongCount,
  unansweredCount: attempt.unansweredCount,
  startedAt: attempt.startedAt,
  submittedAt: attempt.submittedAt,
  timeTakenSeconds: attempt.timeTakenSeconds,
  resultDetails: attempt.resultDetails,
});

export const getActiveAttempt = async (req, res, next) => {
  try {
    const active = await Attempt.findOne({
      user: req.user._id,
      status: 'in_progress',
    }).sort({ createdAt: -1 });

    if (!active) {
      return res.json({
        activeAttempt: null,
        serverTime: new Date().toISOString(),
      });
    }

    if (Date.now() >= active.expiresAt.getTime()) {
      const finalized = await finalizeAttempt({
        attemptId: active._id,
        userId: req.user._id,
      });

      return res.json({
        activeAttempt: null,
        autoSubmittedAttemptId: finalized.attempt ? finalized.attempt._id : active._id,
        serverTime: new Date().toISOString(),
      });
    }

    const serialized = await serializeActiveAttempt(active);
    res.json({
      activeAttempt: serialized,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

export const startTest = async (req, res, next) => {
  try {
    const { durationMinutes, questionsPerTest } = getTestConfig();

    const existing = await Attempt.findOne({
      user: req.user._id,
      status: 'in_progress',
    }).sort({ createdAt: -1 });

    if (existing) {
      if (Date.now() < existing.expiresAt.getTime()) {
        const serialized = await serializeActiveAttempt(existing);
        return res.json({
          resumed: true,
          attempt: serialized,
          serverTime: new Date().toISOString(),
        });
      }

      await finalizeAttempt({ attemptId: existing._id, userId: req.user._id });
    }

    const totalAvailable = await Question.countDocuments();
    if (totalAvailable < questionsPerTest) {
      return res.status(400).json({
        message: `At least ${questionsPerTest} questions are required in the database to start a test (currently ${totalAvailable}).`,
      });
    }

    const sampled = await Question.aggregate([
      { $sample: { size: questionsPerTest } },
      { $project: { _id: 1 } },
    ]);

    const questionIds = sampled.map((q) => q._id);
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

    const attempt = await Attempt.create({
      user: req.user._id,
      questions: questionIds,
      startedAt,
      expiresAt,
      totalQuestions: questionIds.length,
    });

    const serialized = await serializeActiveAttempt(attempt);
    res.status(201).json({
      resumed: false,
      attempt: serialized,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

export const getAttemptById = async (req, res, next) => {
  try {
    const attempt = await Attempt.findOne({
      _id: req.params.attemptId,
      user: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }

    if (attempt.status === 'submitted') {
      return res.json({
        status: 'submitted',
        attemptId: attempt._id,
        serverTime: new Date().toISOString(),
      });
    }

    if (Date.now() >= attempt.expiresAt.getTime()) {
      const finalized = await finalizeAttempt({
        attemptId: attempt._id,
        userId: req.user._id,
      });

      return res.json({
        status: 'submitted',
        autoSubmitted: true,
        attemptId: finalized.attempt ? finalized.attempt._id : attempt._id,
        serverTime: new Date().toISOString(),
      });
    }

    const serialized = await serializeActiveAttempt(attempt);
    res.json({
      status: 'in_progress',
      attempt: serialized,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

export const saveAnswer = async (req, res, next) => {
  try {
    const { questionId, selectedOptionIndex } = req.body || {};
    const parsedIndex = Number(selectedOptionIndex);

    if (!questionId || !Number.isInteger(parsedIndex) || parsedIndex < 0 || parsedIndex > 3) {
      return res.status(400).json({
        message: 'Valid questionId and selectedOptionIndex (0-3) are required.',
      });
    }

    const attempt = await Attempt.findOne({
      _id: req.params.attemptId,
      user: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }

    if (attempt.status === 'submitted') {
      return res.status(409).json({ message: 'Test has already been submitted.' });
    }

    if (Date.now() >= attempt.expiresAt.getTime()) {
      const finalized = await finalizeAttempt({
        attemptId: attempt._id,
        userId: req.user._id,
      });
      return res.status(409).json({
        message: 'Time is up. Test has been auto-submitted.',
        autoSubmitted: true,
        attemptId: finalized.attempt ? finalized.attempt._id : attempt._id,
      });
    }

    const belongsToAttempt = attempt.questions.some(
      (qId) => qId.toString() === String(questionId)
    );
    if (!belongsToAttempt) {
      return res.status(400).json({ message: 'Question does not belong to this test attempt.' });
    }

    await Attempt.updateOne(
      { _id: attempt._id, user: req.user._id, status: 'in_progress' },
      { $set: { [`answers.${questionId}`]: parsedIndex } }
    );

    res.json({
      saved: true,
      questionId: String(questionId),
      selectedOptionIndex: parsedIndex,
    });
  } catch (error) {
    next(error);
  }
};

export const submitAttempt = async (req, res, next) => {
  try {
    const incomingAnswers = req.body?.answers || null;
    const outcome = await finalizeAttempt({
      attemptId: req.params.attemptId,
      userId: req.user._id,
      incomingAnswers,
    });

    if (outcome.error) {
      return res.status(outcome.status).json({ message: outcome.error });
    }

    res.json({
      message: 'Test submitted successfully.',
      result: formatResultPayload(outcome.attempt),
    });
  } catch (error) {
    next(error);
  }
};

export const getAttemptResult = async (req, res, next) => {
  try {
    const attempt = await Attempt.findOne({
      _id: req.params.attemptId,
      user: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }

    if (attempt.status === 'in_progress') {
      if (Date.now() >= attempt.expiresAt.getTime()) {
        const finalized = await finalizeAttempt({
          attemptId: attempt._id,
          userId: req.user._id,
        });
        if (finalized.error) {
          return res.status(finalized.status).json({ message: finalized.error });
        }
        return res.json({ result: formatResultPayload(finalized.attempt) });
      }

      return res.status(400).json({
        message: 'Results are only available after the test is submitted.',
      });
    }

    res.json({ result: formatResultPayload(attempt) });
  } catch (error) {
    next(error);
  }
};

export const getHistory = async (req, res, next) => {
  try {
    const expiredInProgress = await Attempt.find({
      user: req.user._id,
      status: 'in_progress',
      expiresAt: { $lte: new Date() },
    });

    for (const expired of expiredInProgress) {
      await finalizeAttempt({ attemptId: expired._id, userId: req.user._id });
    }

    const attempts = await Attempt.find({
      user: req.user._id,
      status: 'submitted',
    })
      .select(
        '_id score totalQuestions correctCount wrongCount unansweredCount startedAt submittedAt timeTakenSeconds'
      )
      .sort({ submittedAt: -1 })
      .lean();

    res.json({
      count: attempts.length,
      attempts,
    });
  } catch (error) {
    next(error);
  }
};
