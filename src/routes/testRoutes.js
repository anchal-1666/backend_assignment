import { Router } from 'express';
import {
  getActiveAttempt,
  getAttemptById,
  getAttemptResult,
  getHistory,
  saveAnswer,
  startTest,
  submitAttempt,
} from '../controllers/testController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/active', getActiveAttempt);
router.get('/history', getHistory);
router.post('/start', startTest);

router.get('/:attemptId', getAttemptById);
router.put('/:attemptId/answer', saveAnswer);
router.post('/:attemptId/submit', submitAttempt);
router.get('/:attemptId/result', getAttemptResult);

export default router;
