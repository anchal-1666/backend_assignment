import { Router } from 'express';
import {
  createQuestion,
  deleteQuestion,
  listQuestions,
  updateQuestion,
} from '../controllers/adminQuestionController.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(protect, requireAdmin);

router.route('/').get(listQuestions).post(createQuestion);
router.route('/:id').put(updateQuestion).delete(deleteQuestion);

export default router;
