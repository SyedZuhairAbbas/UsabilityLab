import crypto from 'crypto';
import Study from '../models/Study.js';
import Task from '../models/Task.js';
import Session from '../models/Session.js';

const ensureShareToken = async (study) => {
  if (!study.shareToken) {
    study.shareToken = crypto.randomBytes(8).toString('hex');
    await study.save();
  }
  return study.shareToken;
};

// GET /api/sessions/public/:shareToken
export const getPublicStudyByToken = async (req, res, next) => {
  try {
    const { shareToken } = req.params;
    const study = await Study.findOne({ shareToken }).select(
      'title targetUrl description status shareToken'
    );

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Evaluation link is invalid or no longer exists.'
      });
    }

    if (study.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: `This study is currently "${study.status}". Set the study status to Active to accept participant sessions.`
      });
    }

    const tasks = await Task.find({ studyId: study._id }).sort({ order: 1 });

    res.json({
      success: true,
      study,
      tasks
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/sessions/public/:shareToken/start
export const startPublicSession = async (req, res, next) => {
  try {
    const { shareToken } = req.params;
    const participantIdentifier = (req.body.participantIdentifier || '').trim();
    const moderatorModeUsed = Boolean(req.body.moderatorModeUsed);

    if (!participantIdentifier) {
      return res.status(400).json({
        success: false,
        message: 'Participant name or ID is required to start a session.'
      });
    }

    const study = await Study.findOne({ shareToken });
    if (!study || study.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Study is not active for participant sessions.'
      });
    }

    const session = await Session.create({
      studyId: study._id,
      participantIdentifier,
      moderatorModeUsed,
      status: 'in_progress',
      startedAt: new Date()
    });

    res.status(201).json({
      success: true,
      session
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/sessions/public/:sessionId/task
export const recordSessionTaskResult = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const {
      taskId,
      startTime,
      endTime,
      durationSeconds,
      success,
      errorCount,
      moderatorLogged,
      notes,
      isFinalTask
    } = req.body;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Participant session not found.'
      });
    }

    const parsedStart = startTime ? new Date(startTime) : new Date();
    const parsedEnd = endTime ? new Date(endTime) : new Date();
    const computedDuration =
      typeof durationSeconds === 'number'
        ? Math.max(0, Math.round(durationSeconds))
        : Math.max(0, Math.round((parsedEnd - parsedStart) / 1000));

    const resultEntry = {
      taskId,
      participantId: session.participantIdentifier,
      startTime: parsedStart,
      endTime: parsedEnd,
      durationSeconds: computedDuration,
      success: Boolean(success),
      errorCount: Math.max(0, Number(errorCount) || 0),
      moderatorLogged: Boolean(moderatorLogged),
      notes: (notes || '').trim()
    };

    const existingIdx = session.taskResults.findIndex(
      (r) => r.taskId.toString() === String(taskId)
    );

    if (existingIdx >= 0) {
      session.taskResults[existingIdx] = resultEntry;
    } else {
      session.taskResults.push(resultEntry);
    }

    if (isFinalTask) {
      session.status = 'completed';
      session.completedAt = new Date();
    }

    await session.save();

    res.json({
      success: true,
      session
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/studies/:studyId/sessions
export const getStudySessions = async (req, res, next) => {
  try {
    const { studyId } = req.params;
    const study = await Study.findOne({
      _id: studyId,
      researcherId: req.user._id
    });

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Study not found.'
      });
    }

    const shareToken = await ensureShareToken(study);
    const sessions = await Session.find({ studyId: study._id }).sort({
      createdAt: -1
    });

    res.json({
      success: true,
      shareToken,
      sessions
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/studies/:studyId/sessions/:sessionId
export const deleteStudySession = async (req, res, next) => {
  try {
    const { studyId, sessionId } = req.params;
    const study = await Study.findOne({
      _id: studyId,
      researcherId: req.user._id
    });

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Study not found.'
      });
    }

    await Session.findOneAndDelete({ _id: sessionId, studyId: study._id });

    res.json({
      success: true,
      message: 'Session deleted.'
    });
  } catch (err) {
    next(err);
  }
};