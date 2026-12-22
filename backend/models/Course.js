import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  branch: { type: String, required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  thumbnailUrl: { type: String, default: '' },
  category: { type: String, default: '' },
  durationLabel: { type: String, default: '' },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Course', courseSchema);
