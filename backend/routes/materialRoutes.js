import express from 'express';
import { getMaterialUploadUrl, createMaterial, getMaterials, getMaterialDownloadUrl, deleteMaterial } from '../controllers/materialController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/upload-url', protect, teacherOrAdmin, getMaterialUploadUrl);
router.post('/', protect, teacherOrAdmin, createMaterial);
router.get('/', protect, getMaterials);
router.get('/:id/url', protect, getMaterialDownloadUrl);
router.delete('/:id', protect, teacherOrAdmin, deleteMaterial);

export default router;
