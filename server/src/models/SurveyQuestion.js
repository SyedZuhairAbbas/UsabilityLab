import mongoose from 'mongoose';

const surveyQuestionSchema = new mongoose.Schema(
  {
    studyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Study',
      required: true,
      index: true
    },
    phase: {
      type: String,
      enum: ['pre', 'post'],
      required: true
    },
    order: {
      type: Number,
      required: true,
      default: 0
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true
    },
    questionType: {
      type: String,
      enum: ['rating', 'multiple_choice', 'open_text'],
      required: true
    },
    dataCategory: {
      type: String,
      enum: ['quantitative', 'qualitative'],
      required: true
    },
    options: {
      type: [String],
      default: []
    },
    required: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

surveyQuestionSchema.pre('validate', function (next) {
  if (this.questionType === 'open_text') {
    this.dataCategory = 'qualitative';
  } else {
    this.dataCategory = 'quantitative';
  }
  next();
});

surveyQuestionSchema.index({ studyId: 1, phase: 1, order: 1 });

export default mongoose.model('SurveyQuestion', surveyQuestionSchema);