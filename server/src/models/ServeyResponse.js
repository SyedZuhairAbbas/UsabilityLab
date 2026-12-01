import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SurveyQuestion',
      required: true
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    }
  },
  { _id: false }
);

const surveyResponseSchema = new mongoose.Schema(
  {
    studyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Study',
      required: true,
      index: true
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true
    },
    participantIdentifier: {
      type: String,
      required: true,
      trim: true
    },
    phase: {
      type: String,
      enum: ['pre', 'post'],
      required: true
    },
    answers: [answerSchema]
  },
  { timestamps: true }
);

surveyResponseSchema.index({ studyId: 1, phase: 1 });
surveyResponseSchema.index({ sessionId: 1, phase: 1 }, { unique: true });

export default mongoose.model('SurveyResponse', surveyResponseSchema);