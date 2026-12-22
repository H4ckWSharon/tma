import crypto from 'crypto';
import multer from 'multer';
import { Upload } from '@aws-sdk/lib-storage';
import { s3Client, getBucket, getDownloadPresignedUrl, getUploadPresignedUrl } from '../utils/s3Service.js';
import Video from '../models/Video.js';
import Course from '../models/Course.js';
import Material from '../models/Material.js';
import Quiz from '../models/Quiz.js';
import Analytics from '../models/Analytics.js';

const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) cb(null, true);
    else cb(new Error('Only video files are allowed'));
  }
});

const canAccessCourse = (user, course) => {
  if (!course) return false;
  if (user.role === 'Admin') return true;
  if (user.role === 'Student') return course.branch === user.branch;
  if (user.role === 'Teacher') return course.teacherId.toString() === user._id.toString();
  return false;
};

// POST /api/videos/upload (multipart/form-data)
export const uploadVideo = async (req, res) => {
  try {
    const { title, description, courseId, duration, moduleId, order } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ message: 'No video file provided' });
    if (!title || !courseId) return res.status(400).json({ message: 'title and courseId are required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to upload to this course' });
    }

    const key = `videos/${crypto.randomUUID()}-${file.originalname.replace(/\s+/g, '_')}`;

    const uploader = new Upload({
      client: s3Client,
      params: {
        Bucket: getBucket(),
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      },
      queueSize: 4,
      partSize: 5 * 1024 * 1024,
    });

    await uploader.done();

    const video = await Video.create({
      title,
      description: description || '',
      courseId,
      moduleId: moduleId || null,
      order: order ? Number(order) : 0,
      s3Key: key,
      duration: duration ? parseInt(duration, 10) : undefined,
      teacherId: req.user._id
    });

    return res.status(201).json(video);
  } catch (error) {
    console.error('Video upload error:', error);
    return res.status(500).json({ message: error.message });
  }
};

// GET /api/videos/:id — metadata + materials + quiz summary + student progress
export const getVideoDetails = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id).populate('teacherId', 'name');
    if (!video) return res.status(404).json({ message: 'Video not found' });

    const course = await Course.findById(video.courseId);
    if (!canAccessCourse(req.user, course)) {
      return res.status(403).json({ message: 'Not authorized to access this lesson' });
    }

    const [materials, quiz, progress] = await Promise.all([
      Material.find({ videoId: video._id }).sort({ createdAt: -1 }),
      Quiz.findOne({ videoId: video._id, isPublished: true }).select('-questions.correctIndex -questions.explanation'),
      Analytics.findOne({ videoId: video._id, studentId: req.user._id }),
    ]);

    return res.json({
      video,
      course: course ? { _id: course._id, title: course.title, branch: course.branch } : null,
      materials,
      quiz: quiz ? { _id: quiz._id, title: quiz.title, questionCount: quiz.questions.length, passPercentage: quiz.passPercentage } : null,
      progress: progress || null,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// GET /api/videos/:id/url — returns a presigned download URL
export const getVideoUrl = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found' });

    const course = await Course.findById(video.courseId);
    if (!canAccessCourse(req.user, course)) {
      return res.status(403).json({ message: 'Not authorized to stream this video' });
    }

    const url = await getDownloadPresignedUrl(video.s3Key);
    return res.json({ videoUrl: url, title: video.title, duration: video.duration || 0 });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Direct S3 presigned upload URL (actively used by web Teacher Dashboard & mobile)
export const getUploadUrl = async (req, res) => {
  try {
    const { filename, contentType } = req.body;
    if (!filename || !contentType) return res.status(400).json({ message: 'filename and contentType required' });

    const key = `videos/${crypto.randomUUID()}-${filename.replace(/\s+/g, '_')}`;
    const uploadUrl = await getUploadPresignedUrl(key, contentType);

    return res.json({ uploadUrl, key });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Persist video metadata after direct S3 PUT
export const createVideoRecord = async (req, res) => {
  try {
    const { title, description, courseId, duration, s3Key, moduleId, order, requireQuizToComplete } = req.body;
    if (!title || !courseId || !s3Key) {
      return res.status(400).json({ message: 'title, courseId, and s3Key are required' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to add videos to this course' });
    }

    const video = await Video.create({
      title,
      description: description || '',
      courseId,
      moduleId: moduleId || null,
      order: order ? Number(order) : 0,
      requireQuizToComplete: Boolean(requireQuizToComplete),
      s3Key,
      duration: duration ? parseInt(duration, 10) : undefined,
      teacherId: req.user._id
    });

    return res.status(201).json(video);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found' });

    const course = await Course.findById(video.courseId);
    if (req.user.role !== 'Admin' && course?.teacherId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this video' });
    }

    await Promise.all([
      Material.deleteMany({ videoId: video._id }),
      Quiz.deleteMany({ videoId: video._id }),
      Analytics.deleteMany({ videoId: video._id }),
      Video.findByIdAndDelete(video._id),
    ]);
    return res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
