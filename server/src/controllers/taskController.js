import { z } from 'zod';
import Study from '../models/Study.js';
import Task from '../models/Task.js';

const subtaskSchema = z.object({
  order: z.number().int().min(0).default(0),
  description: z.string().trim().min(1, 'Subtask description is required'),
  expectedAction: z.string().trim().min(1, 'Expected action is required'),
  possibleError: z.string().trim().optional().default('')
});

export const createTaskSchema = z.object({
  name: z.string().trim().min(1, 'Task name is required'),
  goal: z.string().trim().min(1, 'Task goal is required'),
  order: z.number().int().min(0).optional(),
  subtasks: z.array(subtaskSchema).optional().default([])
});

export const updateTaskSchema = z.object({
  name: z.string().trim().min(1).optional(),
  goal: z.string().trim().min(1).optional(),
  order: z.number().int().min(0).optional(),
  subtasks: z.array(subtaskSchema).optional()
});

// GET /api/studies/:studyId/tasks
export const getTasks = async (req, res, next) => {
  try {
    const study = await verifyStudyOwnership(req.params.studyId, req.user._id);
    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    const tasks = await Task.find({ studyId: study._id }).sort({ order: 1 });
    res.status(200).json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
};

export const reorderTasksSchema = z.object({
  orderedTaskIds: z.array(z.string().min(1)).min(1)
});

// Helper to verify the study belongs to the logged-in researcher
const verifyStudyOwnership = async (studyId, researcherId) => {
  return Study.findOne({ _id: studyId, researcherId });
};

// POST /api/studies/:studyId/tasks
export const createTask = async (req, res, next) => {
  try {
    const study = await verifyStudyOwnership(req.params.studyId, req.user._id);
    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    const parsed = createTaskSchema.parse(req.body);

    // Auto-assign next order index if not explicitly passed
    const existingCount = await Task.countDocuments({ studyId: study._id });
    const normalizedSubtasks = parsed.subtasks.map((st, idx) => ({
      ...st,
      order: st.order ?? idx + 1
    }));

    const task = await Task.create({
      studyId: study._id,
      name: parsed.name,
      goal: parsed.goal,
      order: parsed.order ?? existingCount + 1,
      subtasks: normalizedSubtasks
    });

    res.status(201).json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/studies/:studyId/tasks/:taskId
export const updateTask = async (req, res, next) => {
  try {
    const study = await verifyStudyOwnership(req.params.studyId, req.user._id);
    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    const parsed = updateTaskSchema.parse(req.body);
    const updatePayload = { ...parsed };

    if (parsed.subtasks) {
      updatePayload.subtasks = parsed.subtasks.map((st, idx) => ({
        ...st,
        order: idx + 1
      }));
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.taskId, studyId: study._id },
      { $set: updatePayload },
      { new: true, runValidators: true }
    );

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    res.status(200).json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/studies/:studyId/tasks/:taskId
export const deleteTask = async (req, res, next) => {
  try {
    const study = await verifyStudyOwnership(req.params.studyId, req.user._id);
    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      studyId: study._id
    });

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Re-normalize remaining task order sequentially
    const remaining = await Task.find({ studyId: study._id }).sort({ order: 1 });
    await Promise.all(
      remaining.map((t, index) =>
        Task.updateOne({ _id: t._id }, { $set: { order: index + 1 } })
      )
    );

    res.status(200).json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/studies/:studyId/tasks/reorder
export const reorderTasks = async (req, res, next) => {
  try {
    const study = await verifyStudyOwnership(req.params.studyId, req.user._id);
    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    const { orderedTaskIds } = reorderTasksSchema.parse(req.body);

    await Promise.all(
      orderedTaskIds.map((taskId, index) =>
        Task.findOneAndUpdate(
          { _id: taskId, studyId: study._id },
          { $set: { order: index + 1 } }
        )
      )
    );

    const tasks = await Task.find({ studyId: study._id }).sort({ order: 1 });
    res.status(200).json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
};