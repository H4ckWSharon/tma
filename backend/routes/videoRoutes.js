import express from 'express';
import { upload, uploadVideo, getVideoDetails, getVideoUrl, getUploadUrl, createVideoRecord, deleteVideo } from '../controllers/videoController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Multipart upload through Node.js
router.post('/upload', protect, teacherOrAdmin, upload.single('video'), uploadVideo);

// Direct S3 presigned upload endpoints (actively used by Teacher web & mobile)
router.post('/upload-url', protect, teacherOrAdmin, getUploadUrl);
router.post('/', protect, teacherOrAdmin, createVideoRecord);

// Lesson details, presigned playback URL & deletion
router.get('/:id/url', protect, getVideoUrl);
router.get('/:id', protect, getVideoDetails);
router.delete('/:id', protect, teacherOrAdmin, deleteVideo);

export default router;
