import mongoose from 'mongoose';

export const NIELSEN_HEURISTICS = [
  'Visibility of System Status',
  'Match Between System and Real World',
  'User Control and Freedom',
  'Consistency and Standards',
  'Error Prevention',
  'Recognition Rather Than Recall',
  'Flexibility and Efficiency of Use',
  'Aesthetic and Minimalist Design',
  'Help Users Recognize, Diagnose, and Recover from Errors',
  'Help and Documentation'
];

const heuristicProblemSchema = new mongoose.Schema(
  {
    studyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Study',
      required: true,
      index: true
    },
    evaluatorName: {
      type: String,
      required: [true, 'Evaluator name is required'],
      trim: true
    },
    inviteToken: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true
    },
    heuristicViolated: {
      type: String,
      enum: NIELSEN_HEURISTICS,
      required: [true, 'Heuristic violated is required']
    },
    severity: {
      type: Number,
      required: true,
      min: 0,
      max: 4
    },
    suggestedSolution: {
      type: String,
      required: [true, 'Suggested solution is required'],
      trim: true
    },
    locationContext: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

heuristicProblemSchema.index({ studyId: 1, heuristicViolated: 1 });
heuristicProblemSchema.index({ studyId: 1, severity: -1 });

export default mongoose.model('HeuristicProblem', heuristicProblemSchema);