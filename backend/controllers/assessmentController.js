import Assessment from '../models/Assessment.js';
import AssessmentAttempt from '../models/AssessmentAttempt.js';
import Course from '../models/Course.js';

export const createAssessment = async (req, res) => {
  try {
    const { title, description, courseId, moduleId, durationMinutes, passPercentage, questions } = req.body;
    if (!title || !courseId || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'title, courseId, and at least 1 question are required' });
    }
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const sanitized = questions.map((q) => ({
      prompt: String(q.prompt || '').trim(),
      options: Array.isArray(q.options) ? q.options.map(o => String(o).trim()).filter(Boolean) : [],
      correctIndex: Number(q.correctIndex),
      explanation: String(q.explanation || '').trim()
    }));

    const assessment = await Assessment.create({
      title: String(title).trim(),
      description: description || '',
      courseId,
      moduleId: moduleId || null,
      durationMinutes: Number(durationMinutes) || 20,
      passPercentage: passPercentage !== undefined ? Number(passPercentage) : 60,
      questions: sanitized,
      createdBy: req.user._id
    });
    return res.status(201).json(assessment);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAssessments = async (req, res) => {
  try {
    let filter = { isPublished: true };
    if (req.query.courseId) filter.courseId = req.query.courseId;
    if (req.query.moduleId) filter.moduleId = req.query.moduleId;

    if (req.user.role === 'Student') {
      const courses = await Course.find({ branch: req.user.branch }).select('_id');
      if (!filter.courseId) filter.courseId = { $in: courses.map(c => c._id) };
    } else if (req.user.role === 'Teacher' && !filter.courseId) {
      const courses = await Course.find({ teacherId: req.user._id }).select('_id');
      filter.courseId = { $in: courses.map(c => c._id) };
      delete filter.isPublished;
    }

    const assessments = await Assessment.find(filter)
      .select('-questions.correctIndex -questions.explanation')
      .populate('courseId', 'title branch')
      .populate('moduleId', 'title order')
      .sort({ createdAt: -1 });

    if (req.user.role === 'Student' && assessments.length > 0) {
      const attempts = await AssessmentAttempt.find({
        studentId: req.user._id,
        assessmentId: { $in: assessments.map(a => a._id) },
        status: { $in: ['submitted', 'expired'] }
      }).sort({ createdAt: -1 });

      const statsMap = new Map();
      for (const att of attempts) {
        const key = att.assessmentId.toString();
        const curr = statsMap.get(key) || { attemptsCount: 0, bestPercentage: 0, passed: false, latestScore: att.score, totalQuestions: att.totalQuestions };
        curr.attemptsCount++;
        if (att.percentage >= curr.bestPercentage) curr.bestPercentage = att.percentage;
        if (att.passed) curr.passed = true;
        statsMap.set(key, curr);
      }

      return res.json(assessments.map(a => ({
        ...a.toObject(),
        questionCount: a.questions.length,
        stats: statsMap.get(a._id.toString()) || null
      })));
    }

    return res.json(assessments.map(a => ({ ...a.toObject(), questionCount: a.questions.length })));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const startAssessment = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('courseId', 'title branch')
      .populate('moduleId', 'title');
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    const course = await Course.findById(assessment.courseId._id || assessment.courseId);
    if (req.user.role === 'Student' && course?.branch !== req.user.branch) {
      return res.status(403).json({ message: 'Not authorized to take this assessment' });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + assessment.durationMinutes * 60 * 1000);

    const attempt = await AssessmentAttempt.create({
      assessmentId: assessment._id,
      studentId: req.user._id,
      startedAt: now,
      expiresAt,
      status: 'in_progress',
      totalQuestions: assessment.questions.length
    });

    // Strictly omit answer keys before submission
    const safeQuestions = assessment.questions.map((q, index) => ({
      index,
      prompt: q.prompt,
      options: q.options
    }));

    return res.status(201).json({
      attemptId: attempt._id,
      assessmentId: assessment._id,
      title: assessment.title,
      description: assessment.description,
      courseTitle: assessment.courseId?.title || '',
      moduleTitle: assessment.moduleId?.title || '',
      durationMinutes: assessment.durationMinutes,
      passPercentage: assessment.passPercentage,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      questions: safeQuestions
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const submitAssessment = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    const { attemptId, answers, autoSubmitted } = req.body;
    const attempt = await AssessmentAttempt.findOne({ _id: attemptId, assessmentId: assessment._id, studentId: req.user._id });
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ message: 'Attempt has already been submitted' });
    }

    const now = new Date();
    const expired = now.getTime() > new Date(attempt.expiresAt).getTime() + 15000; // 15s grace
    const submitted = Array.isArray(answers) ? answers : [];

    let score = 0;
    const breakdown = assessment.questions.map((q, idx) => {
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

    const totalQuestions = assessment.questions.length;
    const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    const passed = percentage >= assessment.passPercentage;

    attempt.submittedAt = now;
    attempt.status = expired ? 'expired' : 'submitted';
    attempt.autoSubmitted = Boolean(autoSubmitted || expired);
    attempt.answers = breakdown.map(b => ({ questionIndex: b.questionIndex, selectedIndex: b.selectedIndex, isCorrect: b.isCorrect }));
    attempt.score = score;
    attempt.percentage = percentage;
    attempt.passed = passed;
    await attempt.save();

    return res.json({
      attemptId: attempt._id,
      score,
      wrongCount: totalQuestions - score,
      totalQuestions,
      percentage,
      passed,
      passPercentage: assessment.passPercentage,
      autoSubmitted: attempt.autoSubmitted,
      breakdown
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAssessmentHistory = async (req, res) => {
  try {
    const attempts = await AssessmentAttempt.find({
      assessmentId: req.params.id,
      studentId: req.user._id,
      status: { $in: ['submitted', 'expired'] }
    }).sort({ createdAt: -1 }).limit(20);
    return res.json(attempts);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteAssessment = async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });
    const course = await Course.findById(assessment.courseId);
    if (req.user.role !== 'Admin' && course?.teacherId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await AssessmentAttempt.deleteMany({ assessmentId: assessment._id });
    await Assessment.findByIdAndDelete(assessment._id);
    return res.json({ message: 'Assessment deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
