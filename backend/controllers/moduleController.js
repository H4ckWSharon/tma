import Module from '../models/Module.js';
import Course from '../models/Course.js';
import Video from '../models/Video.js';

export const createModule = async (req, res) => {
  try {
    const { courseId, title, description, order } = req.body;
    if (!courseId || !title) {
      return res.status(400).json({ message: 'courseId and title are required' });
    }
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to modify this course' });
    }

    const nextOrder = order !== undefined ? Number(order) : await Module.countDocuments({ courseId });
    const mod = await Module.create({
      courseId,
      title: String(title).trim(),
      description: description || '',
      order: nextOrder,
      createdBy: req.user._id
    });
    return res.status(201).json(mod);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getModulesByCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role === 'Student' && course.branch !== req.user.branch) {
      return res.status(403).json({ message: 'Not authorized to access this course' });
    }
    const modules = await Module.find({ courseId: course._id }).sort({ order: 1, createdAt: 1 });
    return res.json(modules);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteModule = async (req, res) => {
  try {
    const mod = await Module.findById(req.params.id);
    if (!mod) return res.status(404).json({ message: 'Module not found' });
    const course = await Course.findById(mod.courseId);
    if (req.user.role !== 'Admin' && course?.teacherId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this module' });
    }

    await Video.updateMany({ moduleId: mod._id }, { $set: { moduleId: null } });
    await Module.findByIdAndDelete(mod._id);
    return res.json({ message: 'Module deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
