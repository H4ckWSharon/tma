import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  s3Key: { type: String, required: true },
  duration: { type: Number },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', default: null },
  order: { type: Number, default: 0 },
  thumbnailUrl: { type: String, default: '' },
  requireQuizToComplete: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model('Video', videoSchema);
