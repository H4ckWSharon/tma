import crypto from 'crypto';
import Material from '../models/Material.js';
import Course from '../models/Course.js';
import { getUploadPresignedUrl, getDownloadPresignedUrl } from '../utils/s3Service.js';

export const getMaterialUploadUrl = async (req, res) => {
  try {
    const { filename, contentType } = req.body;
    if (!filename || !contentType) {
      return res.status(400).json({ message: 'filename and contentType required' });
    }
    const key = `materials/${crypto.randomUUID()}-${String(filename).replace(/\s+/g, '_')}`;
    const uploadUrl = await getUploadPresignedUrl(key, contentType);
    return res.json({ uploadUrl, key });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createMaterial = async (req, res) => {
  try {
    const { courseId, moduleId, videoId, title, type, description, s3Key, mimeType, sizeBytes, contentText } = req.body;
    if (!courseId || !title) {
      return res.status(400).json({ message: 'courseId and title are required' });
    }
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to upload materials for this course' });
    }

    const material = await Material.create({
      courseId,
      moduleId: moduleId || null,
      videoId: videoId || null,
      title: String(title).trim(),
      type: ['pdf', 'notes', 'questions', 'guide'].includes(type) ? type : 'pdf',
      description: description || '',
      s3Key: s3Key || '',
      mimeType: mimeType || '',
      sizeBytes: Number(sizeBytes) || 0,
      contentText: contentText || '',
      uploadedBy: req.user._id
    });
    return res.status(201).json(material);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getMaterials = async (req, res) => {
  try {
    let filter = {};
    if (req.query.courseId) filter.courseId = req.query.courseId;
    if (req.query.videoId) filter.videoId = req.query.videoId;
    if (req.query.moduleId) filter.moduleId = req.query.moduleId;

    if (req.user.role === 'Student') {
      const allowedCourses = await Course.find({ branch: req.user.branch }).select('_id');
      const allowedIds = allowedCourses.map(c => c._id.toString());
      if (filter.courseId && !allowedIds.includes(String(filter.courseId))) {
        return res.status(403).json({ message: 'Not authorized to access materials for this course' });
      }
      if (!filter.courseId) filter.courseId = { $in: allowedCourses.map(c => c._id) };
    } else if (req.user.role === 'Teacher' && !filter.courseId) {
      const ownCourses = await Course.find({ teacherId: req.user._id }).select('_id');
      filter.courseId = { $in: ownCourses.map(c => c._id) };
    }

    const materials = await Material.find(filter)
      .populate('courseId', 'title branch')
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json(materials);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getMaterialDownloadUrl = async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ message: 'Material not found' });

    const course = await Course.findById(material.courseId);
    if (req.user.role === 'Student' && course?.branch !== req.user.branch) {
      return res.status(403).json({ message: 'Not authorized to access this material' });
    }
    if (req.user.role === 'Teacher' && course?.teacherId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this material' });
    }

    if (!material.s3Key) {
      return res.json({ url: null, contentText: material.contentText || '', title: material.title, type: material.type });
    }

    const url = await getDownloadPresignedUrl(material.s3Key);
    return res.json({ url, title: material.title, mimeType: material.mimeType || 'application/pdf', type: material.type });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteMaterial = async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ message: 'Material not found' });
    const course = await Course.findById(material.courseId);
    if (req.user.role !== 'Admin' && course?.teacherId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this material' });
    }
    await Material.findByIdAndDelete(material._id);
    return res.json({ message: 'Material deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
