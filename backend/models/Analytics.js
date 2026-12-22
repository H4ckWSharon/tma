import mongoose from 'mongoose';

const analyticsSchema = new mongoose.Schema({
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  watchDuration: { type: Number, default: 0 },
  completionPercentage: { type: Number, default: 0 },
  lastPositionSeconds: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started'
  },
  completedAt: { type: Date, default: null },
  lastWatchedAt: { type: Date, default: Date.now }
}, { timestamps: true });

analyticsSchema.index({ videoId: 1, studentId: 1 }, { unique: true });

export default mongoose.model('Analytics', analyticsSchema);
