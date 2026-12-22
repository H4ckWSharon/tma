import mongoose from 'mongoose';

const assessmentAnswerSchema = new mongoose.Schema({
  questionIndex: { type: Number, required: true },
  selectedIndex: { type: Number, default: -1 },
  isCorrect: { type: Boolean, required: true }
}, { _id: false });

const assessmentAttemptSchema = new mongoose.Schema({
  assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment', required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startedAt: { type: Date, required: true, default: Date.now },
  expiresAt: { type: Date, required: true },
  submittedAt: { type: Date, default: null },
  status: {
    type: String,
    enum: ['in_progress', 'submitted', 'expired'],
    default: 'in_progress'
  },
  answers: { type: [assessmentAnswerSchema], default: [] },
  score: { type: Number, default: 0 },
  totalQuestions: { type: Number, required: true },
  percentage: { type: Number, default: 0 },
  passed: { type: Boolean, default: false },
  autoSubmitted: { type: Boolean, default: false }
}, { timestamps: true });

assessmentAttemptSchema.index({ studentId: 1, assessmentId: 1, createdAt: -1 });

export default mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
