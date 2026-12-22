import Course from '../models/Course.js';
import Video from '../models/Video.js';
import Module from '../models/Module.js';
import Material from '../models/Material.js';
import Quiz from '../models/Quiz.js';
import Assessment from '../models/Assessment.js';

export const createCourse = async (req, res) => {
  const { title, description, branch, thumbnailUrl, category, durationLabel } = req.body;
  try {
    if (!title || !branch) {
      return res.status(400).json({ message: 'title and branch are required' });
    }
    const course = await Course.create({
      title: String(title).trim(),
      description: description || '',
      branch,
      thumbnailUrl: thumbnailUrl || '',
      category: category || branch,
      durationLabel: durationLabel || '',
      teacherId: req.user._id
    });
    return res.status(201).json(course);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getCourses = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'Student') {
      filter.branch = req.user.branch;
    } else if (req.user.role === 'Teacher') {
      filter.teacherId = req.user._id;
    }

    const courses = await Course.find(filter)
      .populate('teacherId', 'name branch')
      .sort({ createdAt: -1 });
    return res.json(courses);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate('teacherId', 'name branch');
    if (!course) return res.status(404).json({ message: 'Course not found' });

    // Authorization check
    if (req.user.role === 'Student' && course.branch !== req.user.branch) {
      return res.status(403).json({ message: 'Not authorized to access this course' });
    }
    if (req.user.role === 'Teacher' && course.teacherId?._id?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this course' });
    }

    const [videos, modules, materials, quizzes, assessments] = await Promise.all([
      Video.find({ courseId: course._id }).sort({ order: 1, createdAt: 1 }),
      Module.find({ courseId: course._id }).sort({ order: 1, createdAt: 1 }),
      Material.find({ courseId: course._id }).sort({ createdAt: -1 }),
      Quiz.find({ courseId: course._id }).select('-questions.correctIndex -questions.explanation'),
      Assessment.find({ courseId: course._id }).select('-questions.correctIndex -questions.explanation'),
    ]);

    return res.json({ course, videos, modules, materials, quizzes, assessments });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this course' });
    }

    await Promise.all([
      Video.deleteMany({ courseId: course._id }),
      Module.deleteMany({ courseId: course._id }),
      Material.deleteMany({ courseId: course._id }),
      Quiz.deleteMany({ courseId: course._id }),
      Assessment.deleteMany({ courseId: course._id }),
    ]);
    await Course.findByIdAndDelete(req.params.id);

    return res.json({ message: 'Course and its videos deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
