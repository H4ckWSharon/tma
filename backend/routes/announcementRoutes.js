import express from 'express';
import { createAnnouncement, getAnnouncements, deleteAnnouncement } from '../controllers/announcementController.js';
import { protect, teacherOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, teacherOrAdmin, createAnnouncement)
  .get(protect, getAnnouncements);

router.delete('/:id', protect, teacherOrAdmin, deleteAnnouncement);

export default router;
