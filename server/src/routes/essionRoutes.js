import express from 'express';
import {
  getPublicStudyByToken,
  startPublicSession,
  recordSessionTaskResult
} from '../controllers/sessionController.js';

const router = express.Router();

router.get('/public/:shareToken', getPublicStudyByToken);
router.post('/public/:shareToken/start', startPublicSession);
router.patch('/public/:sessionId/task', recordSessionTaskResult);

export default router;