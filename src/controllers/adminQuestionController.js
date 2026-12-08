import Question from '../models/Question.js';

const validateQuestionPayload = (body) => {
  const { questionText, options, correctOptionIndex, category } = body || {};

  if (!questionText || typeof questionText !== 'string' || questionText.trim().length < 5) {
    return { error: 'Question text must be at least 5 characters long.' };
  }

  if (!Array.isArray(options) || options.length !== 4) {
    return { error: 'Exactly 4 options are required.' };
  }

  const cleanedOptions = options.map((opt) => (typeof opt === 'string' ? opt.trim() : ''));
  if (cleanedOptions.some((opt) => opt.length === 0)) {
    return { error: 'All 4 options must be non-empty.' };
  }

  const parsedIndex = Number(correctOptionIndex);
  if (!Number.isInteger(parsedIndex) || parsedIndex < 0 || parsedIndex > 3) {
    return { error: 'Correct option index must be an integer between 0 and 3.' };
  }

  return {
    data: {
      questionText: questionText.trim(),
      options: cleanedOptions,
      correctOptionIndex: parsedIndex,
      category:
        typeof category === 'string' && category.trim().length > 0
          ? category.trim()
          : 'General',
    },
  };
};

export const listQuestions = async (_req, res, next) => {
  try {
    const questions = await Question.find()
      .select('+correctOptionIndex')
      .sort({ createdAt: -1 });

    res.json({
      count: questions.length,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

export const createQuestion = async (req, res, next) => {
  try {
    const { error, data } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const question = await Question.create({
      ...data,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: 'Question created successfully.',
      question,
    });
  } catch (error) {
    next(error);
  }
};

export const updateQuestion = async (req, res, next) => {
  try {
    const { error, data } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    ).select('+correctOptionIndex');

    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    res.json({
      message: 'Question updated successfully.',
      question,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    res.json({
      message: 'Question deleted successfully.',
      deletedId: question._id,
    });
  } catch (error) {
    next(error);
  }
};
