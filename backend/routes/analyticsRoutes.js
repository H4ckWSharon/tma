import express from 'express';
import { updateWatchTime, getAnalytics, getMyProgress, getCourseAnalytics } from '../controllers/analyticsController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/watch-time', protect, updateWatchTime);
router.get('/my-progress', protect, getMyProgress);
router.get('/course/:courseId', protect, teacherOrAdmin, getCourseAnalytics);
router.get('/', protect, teacherOrAdmin, getAnalytics);

export default router;
