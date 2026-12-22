import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', default: null },
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', default: null, index: true },
  title: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['pdf', 'notes', 'questions', 'guide'],
    default: 'pdf'
  },
  description: { type: String, default: '' },
  s3Key: { type: String, default: '' },
  mimeType: { type: String, default: '' },
  sizeBytes: { type: Number, default: 0 },
  contentText: { type: String, default: '' },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model('Material', materialSchema);
