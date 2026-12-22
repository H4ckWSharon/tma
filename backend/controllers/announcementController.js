import Announcement from '../models/Announcement.js';

export const createAnnouncement = async (req, res) => {
  try {
    const { title, body, branch, courseId, priority } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: 'title and body are required' });
    }
    const announcement = await Announcement.create({
      title: String(title).trim(),
      body: String(body).trim(),
      branch: branch || (req.user.role === 'Teacher' ? req.user.branch : 'All'),
      courseId: courseId || null,
      priority: ['normal', 'important', 'urgent'].includes(priority) ? priority : 'normal',
      createdBy: req.user._id
    });
    return res.status(201).json(announcement);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAnnouncements = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'Student') {
      filter.$or = [{ branch: 'All' }, { branch: req.user.branch }];
    } else if (req.user.role === 'Teacher') {
      filter.$or = [{ branch: 'All' }, { branch: req.user.branch }, { createdBy: req.user._id }];
    }
    const list = await Announcement.find(filter)
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteAnnouncement = async (req, res) => {
  try {
    const item = await Announcement.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Announcement not found' });
    if (req.user.role !== 'Admin' && item.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await Announcement.findByIdAndDelete(item._id);
    return res.json({ message: 'Announcement deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
