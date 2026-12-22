import express from 'express';
import { createAssessment, getAssessments, startAssessment, submitAssessment, getAssessmentHistory, deleteAssessment } from '../controllers/assessmentController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, teacherOrAdmin, createAssessment)
  .get(protect, getAssessments);

router.post('/:id/start', protect, startAssessment);
router.post('/:id/submit', protect, submitAssessment);
router.get('/:id/history', protect, getAssessmentHistory);
router.delete('/:id', protect, teacherOrAdmin, deleteAssessment);

export default router;
