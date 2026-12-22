import mongoose from 'mongoose';

const assessmentQuestionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true },
  options: {
    type: [String],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 2 && arr.length <= 6,
      message: 'Each question must have between 2 and 6 options'
    },
    required: true
  },
  correctIndex: { type: Number, required: true, min: 0 },
  explanation: { type: String, default: '' }
}, { _id: false });

const assessmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', default: null, index: true },
  durationMinutes: { type: Number, default: 20, min: 1, max: 180 },
  passPercentage: { type: Number, default: 60, min: 0, max: 100 },
  questions: { type: [assessmentQuestionSchema], default: [] },
  isPublished: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model('Assessment', assessmentSchema);
