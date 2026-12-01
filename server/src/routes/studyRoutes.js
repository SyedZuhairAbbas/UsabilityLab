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
  createTask,
  updateTask,
  deleteTask,
  reorderTasks
} from '../controllers/taskController.js';

const router = express.Router();

// All study & task management routes require an authenticated researcher
router.use(protect);

// Study CRUD
router.route('/').get(getStudies).post(createStudy);
router.route('/:id').get(getStudyById).patch(updateStudy).delete(deleteStudy);

// Task Analysis CRUD & Reordering nested under a study
router.post('/:studyId/tasks', createTask);
router.patch('/:studyId/tasks/reorder', reorderTasks);
router
  .route('/:studyId/tasks/:taskId')
  .patch(updateTask)
  .delete(deleteTask);

export default router;