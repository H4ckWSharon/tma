import Analytics from '../models/Analytics.js';
import Video from '../models/Video.js';
import Course from '../models/Course.js';
import User from '../models/User.js';

const computeStatus = (pct) => {
  if (pct >= 90) return 'completed';
  if (pct > 0) return 'in_progress';
  return 'not_started';
};

const updateUserStreak = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return;
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const lastKey = user.lastActiveDate ? user.lastActiveDate.toISOString().slice(0, 10) : null;
  if (lastKey === todayKey) return;

  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  user.streakDays = lastKey === yesterdayKey ? (user.streakDays || 0) + 1 : 1;
  user.lastActiveDate = now;
  await user.save();
};

export const updateWatchTime = async (req, res) => {
  const { videoId, watchDuration, completionPercentage, lastPositionSeconds } = req.body;
  try {
    if (!videoId) return res.status(400).json({ message: 'videoId is required' });

    const safeWatch = Math.max(0, Number(watchDuration) || 0);
    const safePct = Math.min(100, Math.max(0, Number(completionPercentage) || 0));
    const safePos = Math.max(0, Number(lastPositionSeconds ?? watchDuration) || 0);

    let record = await Analytics.findOne({ videoId, studentId: req.user._id });
    if (record) {
      record.watchDuration = Math.max(record.watchDuration, safeWatch);
      record.completionPercentage = Math.max(record.completionPercentage, safePct);
      record.lastPositionSeconds = safePos;
      record.lastWatchedAt = new Date();
      record.status = computeStatus(record.completionPercentage);
      if (record.status === 'completed' && !record.completedAt) {
        record.completedAt = new Date();
      }
      await record.save();
    } else {
      const status = computeStatus(safePct);
      record = await Analytics.create({
        videoId,
        studentId: req.user._id,
        watchDuration: safeWatch,
        completionPercentage: safePct,
        lastPositionSeconds: safePos,
        lastWatchedAt: new Date(),
        status,
        completedAt: status === 'completed' ? new Date() : null
      });
    }

    updateUserStreak(req.user._id).catch(() => {});
    return res.json(record);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAnalytics = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'Teacher' && !req.query.videoId) {
      return res.status(400).json({ message: 'videoId required for teachers' });
    }
    if (req.query.videoId) {
      filter.videoId = req.query.videoId;
      if (req.user.role === 'Teacher') {
        const video = await Video.findById(req.query.videoId);
        if (!video) return res.status(404).json({ message: 'Video not found' });
        const course = await Course.findById(video.courseId);
        if (!course || course.teacherId.toString() !== req.user._id.toString()) {
          return res.status(403).json({ message: 'Not authorized to view analytics for this video' });
        }
      }
    }

    const data = await Analytics.find(filter)
      .populate('studentId', 'name branch tokenCode')
      .sort({ lastWatchedAt: -1 });
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getMyProgress = async (req, res) => {
  try {
    const courses = await Course.find({ branch: req.user.branch }).select('_id title branch teacherId');
    const courseIds = courses.map(c => c._id);
    const [videos, records, user] = await Promise.all([
      Video.find({ courseId: { $in: courseIds } }).select('_id courseId moduleId title duration'),
      Analytics.find({ studentId: req.user._id }).sort({ lastWatchedAt: -1 }),
      User.findById(req.user._id).select('streakDays lastActiveDate'),
    ]);

    const recordMap = new Map(records.map(r => [r.videoId.toString(), r]));
    const videoMap = new Map(videos.map(v => [v._id.toString(), v]));

    let totalCompleted = 0;
    let totalInProgress = 0;
    const courseProgress = courses.map(course => {
      const cVideos = videos.filter(v => v.courseId.toString() === course._id.toString());
      let completed = 0;
      let inProgress = 0;
      let lastWatchedVideo = null;
      let lastTime = 0;

      for (const v of cVideos) {
        const rec = recordMap.get(v._id.toString());
        if (!rec) continue;
        if (rec.status === 'completed' || rec.completionPercentage >= 90) completed++;
        else if (rec.completionPercentage > 0) inProgress++;

        const t = new Date(rec.lastWatchedAt || rec.updatedAt).getTime();
        if (t > lastTime) {
          lastTime = t;
          lastWatchedVideo = {
            videoId: v._id,
            title: v.title,
            lastPositionSeconds: rec.lastPositionSeconds || 0,
            completionPercentage: rec.completionPercentage || 0
          };
        }
      }

      totalCompleted += completed;
      totalInProgress += inProgress;
      const pct = cVideos.length > 0 ? Math.round((completed / cVideos.length) * 100) : 0;

      return {
        courseId: course._id,
        title: course.title,
        totalClasses: cVideos.length,
        completedClasses: completed,
        inProgressClasses: inProgress,
        notStartedClasses: Math.max(0, cVideos.length - completed - inProgress),
        completionPercentage: pct,
        lastWatchedVideo
      };
    });

    const totalClasses = videos.length;
    const overallCompletion = totalClasses > 0 ? Math.round((totalCompleted / totalClasses) * 100) : 0;

    const recentActivity = records.slice(0, 10).map(r => {
      const v = videoMap.get(r.videoId.toString());
      return {
        videoId: r.videoId,
        courseId: v?.courseId || null,
        title: v?.title || 'Lesson',
        completionPercentage: r.completionPercentage || 0,
        lastPositionSeconds: r.lastPositionSeconds || 0,
        status: r.status || computeStatus(r.completionPercentage || 0),
        lastWatchedAt: r.lastWatchedAt || r.updatedAt
      };
    });

    const videoProgress = {};
    for (const r of records) {
      videoProgress[r.videoId.toString()] = {
        watchDuration: r.watchDuration || 0,
        completionPercentage: r.completionPercentage || 0,
        lastPositionSeconds: r.lastPositionSeconds || 0,
        status: r.status || computeStatus(r.completionPercentage || 0),
        lastWatchedAt: r.lastWatchedAt || r.updatedAt
      };
    }

    return res.json({
      overallCompletion,
      totalClasses,
      completedClasses: totalCompleted,
      inProgressClasses: totalInProgress,
      streakDays: user?.streakDays || 0,
      courseProgress,
      videoProgress,
      recentActivity
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getCourseAnalytics = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role !== 'Admin' && course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this course analytics' });
    }

    const [videos, students] = await Promise.all([
      Video.find({ courseId: course._id }).select('_id title'),
      User.find({ role: 'Student', branch: course.branch }).select('_id name tokenCode branch isActive')
    ]);
    const videoIds = videos.map(v => v._id);
    const records = await Analytics.find({ videoId: { $in: videoIds } });

    const studentStats = students.map(st => {
      const stRecords = records.filter(r => r.studentId.toString() === st._id.toString());
      const completed = stRecords.filter(r => (r.completionPercentage || 0) >= 90).length;
      const watchSeconds = stRecords.reduce((sum, r) => sum + (r.watchDuration || 0), 0);
      const pct = videos.length > 0 ? Math.round((completed / videos.length) * 100) : 0;
      return {
        studentId: st._id,
        name: st.name,
        tokenCode: st.tokenCode,
        branch: st.branch,
        isActive: st.isActive,
        completedClasses: completed,
        totalClasses: videos.length,
        completionPercentage: pct,
        totalWatchSeconds: watchSeconds
      };
    });

    return res.json({
      courseId: course._id,
      title: course.title,
      totalClasses: videos.length,
      totalStudents: students.length,
      students: studentStats
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
