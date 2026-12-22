import express from 'express';
import { createQuiz, getQuizzes, getQuizById, submitQuiz, deleteQuiz } from '../controllers/quizController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, teacherOrAdmin, createQuiz)
  .get(protect, getQuizzes);

router.route('/:id')
  .get(protect, getQuizById)
  .delete(protect, teacherOrAdmin, deleteQuiz);

router.post('/:id/submit', protect, submitQuiz);

export default router;
