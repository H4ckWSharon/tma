import express from 'express';
import { createModule, getModulesByCourse, deleteModule } from '../controllers/moduleController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, teacherOrAdmin, createModule);
router.get('/course/:courseId', protect, getModulesByCourse);
router.delete('/:id', protect, teacherOrAdmin, deleteModule);

export default router;
