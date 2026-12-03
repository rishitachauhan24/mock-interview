import mongoose from 'mongoose';

const evaluationSchema = new mongoose.Schema({
  score: { type: Number, min: 0, max: 10, required: true },
  technicalCorrectness: { type: Number, min: 0, max: 10, required: true },
  conceptualUnderstanding: { type: Number, min: 0, max: 10, required: true },
  clarity: { type: Number, min: 0, max: 10, required: true },
  completeness: { type: Number, min: 0, max: 10, required: true },
  strengths: { type: [String], default: [] },
  improvements: { type: [String], default: [] },
  improvedAnswer: { type: String, required: true },
}, { _id: false });

const questionSchema = new mongoose.Schema({
  questionNumber: { type: Number, min: 1, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  question: { type: String, required: true, trim: true },
  generatedAt: { type: Date, default: Date.now },
  answer: { type: String, default: null, trim: true },
  answeredAt: { type: Date, default: null },
  evaluation: { type: evaluationSchema, default: null },
}, { _id: true });

const finalReportSchema = new mongoose.Schema({
  jobRole: { type: String, required: true },
  difficulty: { type: String, required: true },
  totalQuestionsAttempted: { type: Number, min: 1, required: true },
  averageScore: { type: Number, min: 0, max: 10, required: true },
  overallPerformanceSummary: { type: String, required: true },
  strengths: { type: [String], default: [] },
  weakAreas: { type: [String], default: [] },
  preparationRecommendations: { type: [String], default: [] },
}, { _id: false });

const interviewSchema = new mongoose.Schema({
  jobRole: {
    type: String,
    enum: [
      'Frontend Developer',
      'Backend Developer',
      'Full Stack Developer',
      'Python Developer',
      'Java Developer',
    ],
    required: true,
  },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  totalQuestions: { type: Number, enum: [5, 10, 15], required: true },
  status: { type: String, enum: ['active', 'completed'], default: 'active' },
  questions: { type: [questionSchema], default: [] },
  finalReport: { type: finalReportSchema, default: null },
  completedAt: { type: Date, default: null },
}, {
  timestamps: true,
  optimisticConcurrency: true,
});

export default mongoose.model('Interview', interviewSchema);