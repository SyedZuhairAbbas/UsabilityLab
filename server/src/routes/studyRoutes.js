import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getStudies,
  getStudyById,
  createStudy,
  updateStudy,
  deleteStudy
} from '../controllers/studyController.js';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  reorderTasks
} from '../controllers/taskController.js';
import {
  getStudySessions,
  deleteStudySession
} from '../controllers/sessionController.js';

const router = express.Router();

// All study & task management routes require an authenticated researcher
router.use(protect);

// Study CRUD
router.route('/').get(getStudies).post(createStudy);
router.route('/:id').get(getStudyById).patch(updateStudy).delete(deleteStudy);

// Task Analysis CRUD & Reordering nested under a study
router.route('/:studyId/tasks').get(getTasks).post(createTask);
router.patch('/:studyId/tasks/reorder', reorderTasks);
router
  .route('/:studyId/tasks/:taskId')
  .patch(updateTask)
  .put(updateTask)
  .delete(deleteTask);

// Researcher session feed & deletion for a study
router.route('/:studyId/sessions').get(getStudySessions);
router.route('/:studyId/sessions/:sessionId').delete(deleteStudySession);

export default router;