import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Course from '../models/Course.js';
import Video from '../models/Video.js';

export const createQuiz = async (req, res) => {
  try {
    const { title, description, videoId, courseId, moduleId, passPercentage, questions } = req.body;
    if (!title || !videoId || !courseId || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'title, videoId, courseId, and at least 1 question are required' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to create quiz for this course' });
    }

    const sanitized = questions.map((q) => ({
      prompt: String(q.prompt || '').trim(),
      options: Array.isArray(q.options) ? q.options.map(o => String(o).trim()).filter(Boolean) : [],
      correctIndex: Number(q.correctIndex),
      explanation: String(q.explanation || '').trim()
    }));

    const quiz = await Quiz.create({
      title: String(title).trim(),
      description: description || '',
      videoId,
      courseId,
      moduleId: moduleId || null,
      passPercentage: passPercentage !== undefined ? Number(passPercentage) : 60,
      questions: sanitized,
      createdBy: req.user._id
    });
    return res.status(201).json(quiz);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getQuizzes = async (req, res) => {
  try {
    let filter = { isPublished: true };
    if (req.query.videoId) filter.videoId = req.query.videoId;
    if (req.query.courseId) filter.courseId = req.query.courseId;

    if (req.user.role === 'Student') {
      const courses = await Course.find({ branch: req.user.branch }).select('_id');
      if (!filter.courseId) filter.courseId = { $in: courses.map(c => c._id) };
    } else if (req.user.role === 'Teacher' && !filter.courseId) {
      const courses = await Course.find({ teacherId: req.user._id }).select('_id');
      filter.courseId = { $in: courses.map(c => c._id) };
      delete filter.isPublished;
    }

    const quizzes = await Quiz.find(filter)
      .select('-questions.correctIndex -questions.explanation')
      .populate('videoId', 'title')
      .populate('courseId', 'title branch')
      .sort({ createdAt: -1 });

    // Attach best attempt for students
    if (req.user.role === 'Student' && quizzes.length > 0) {
      const attempts = await QuizAttempt.find({
        studentId: req.user._id,
        quizId: { $in: quizzes.map(q => q._id) }
      }).sort({ percentage: -1 });
      const bestMap = new Map();
      for (const a of attempts) {
        const key = a.quizId.toString();
        if (!bestMap.has(key)) bestMap.set(key, { percentage: a.percentage, passed: a.passed, score: a.score, totalQuestions: a.totalQuestions });
      }
      return res.json(quizzes.map(q => ({
        ...q.toObject(),
        questionCount: q.questions.length,
        bestAttempt: bestMap.get(q._id.toString()) || null
      })));
    }

    return res.json(quizzes.map(q => ({ ...q.toObject(), questionCount: q.questions.length })));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('videoId', 'title').populate('courseId', 'title branch');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const course = await Course.findById(quiz.courseId._id || quiz.courseId);
    if (req.user.role === 'Student' && course?.branch !== req.user.branch) {
      return res.status(403).json({ message: 'Not authorized to access this quiz' });
    }

    // Never expose answer keys to students before submission!
    const safeQuestions = quiz.questions.map((q, index) => ({
      index,
      prompt: q.prompt,
      options: q.options,
      ...(req.user.role !== 'Student' ? { correctIndex: q.correctIndex, explanation: q.explanation } : {})
    }));

    const attempts = await QuizAttempt.find({ quizId: quiz._id, studentId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);

    return res.json({
      _id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      videoId: quiz.videoId,
      courseId: quiz.courseId,
      passPercentage: quiz.passPercentage,
      questions: safeQuestions,
      attempts
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const submitQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const course = await Course.findById(quiz.courseId);
    if (req.user.role === 'Student' && course?.branch !== req.user.branch) {
      return res.status(403).json({ message: 'Not authorized to submit this quiz' });
    }

    const submitted = Array.isArray(req.body.answers) ? req.body.answers : [];
    let score = 0;
    const breakdown = quiz.questions.map((q, idx) => {
      const selected = submitted[idx] !== undefined && submitted[idx] !== null ? Number(submitted[idx]) : -1;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score++;
      return {
        questionIndex: idx,
        prompt: q.prompt,
        options: q.options,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation || ''
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    const passed = percentage >= quiz.passPercentage;

    const attempt = await QuizAttempt.create({
      quizId: quiz._id,
      videoId: quiz.videoId,
      studentId: req.user._id,
      answers: breakdown.map(b => ({ questionIndex: b.questionIndex, selectedIndex: b.selectedIndex, isCorrect: b.isCorrect })),
      score,
      totalQuestions,
      percentage,
      passed
    });

    // If video requires quiz, mark completed upon passing
    if (passed) {
      await Video.findById(quiz.videoId).then(async (vid) => {
        if (vid && vid.requireQuizToComplete) {
          const Analytics = (await import('../models/Analytics.js')).default;
          await Analytics.findOneAndUpdate(
            { videoId: vid._id, studentId: req.user._id },
            { $set: { status: 'completed', completionPercentage: 100, completedAt: new Date() } },
            { upsert: true }
          );
        }
      }).catch(() => {});
    }

    return res.status(201).json({
      attemptId: attempt._id,
      score,
      wrongCount: totalQuestions - score,
      totalQuestions,
      percentage,
      passed,
      passPercentage: quiz.passPercentage,
      breakdown
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const course = await Course.findById(quiz.courseId);
    if (req.user.role !== 'Admin' && course?.teacherId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await QuizAttempt.deleteMany({ quizId: quiz._id });
    await Quiz.findByIdAndDelete(quiz._id);
    return res.json({ message: 'Quiz deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
