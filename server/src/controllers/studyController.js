import { z } from 'zod';
import Study from '../models/Study.js';
import Task from '../models/Task.js';

export const createStudySchema = z.object({
  title: z.string().trim().min(1, 'Study title is required').max(200),
  description: z.string().trim().optional().default(''),
  targetUrl: z.string().trim().min(1, 'Target URL is required'),
  status: z.enum(['draft', 'active', 'closed']).optional().default('draft'),
  conclusions: z.string().optional().default('')
});

export const updateStudySchema = createStudySchema.partial();

// GET /api/studies
export const getStudies = async (req, res, next) => {
  try {
    const studies = await Study.find({ researcherId: req.user._id }).sort({
      createdAt: -1
    });

    // Attach task counts so the dashboard cards can display them immediately
    const studyIds = studies.map((s) => s._id);
    const taskCounts = await Task.aggregate([
      { $match: { studyId: { $in: studyIds } } },
      { $group: { _id: '$studyId', count: { $sum: 1 } } }
    ]);

    const countMap = Object.fromEntries(
      taskCounts.map((item) => [item._id.toString(), item.count])
    );

    const enriched = studies.map((study) => ({
      ...study.toObject(),
      taskCount: countMap[study._id.toString()] || 0
    }));

    res.status(200).json({ success: true, studies: enriched });
  } catch (err) {
    next(err);
  }
};

// GET /api/studies/:id
export const getStudyById = async (req, res, next) => {
  try {
    const study = await Study.findOne({
      _id: req.params.id,
      researcherId: req.user._id
    });

    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    const tasks = await Task.find({ studyId: study._id }).sort({ order: 1, createdAt: 1 });

    res.status(200).json({
      success: true,
      study,
      tasks
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/studies
export const createStudy = async (req, res, next) => {
  try {
    const parsed = createStudySchema.parse(req.body);

    const study = await Study.create({
      ...parsed,
      researcherId: req.user._id
    });

    res.status(201).json({ success: true, study });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/studies/:id
export const updateStudy = async (req, res, next) => {
  try {
    const parsed = updateStudySchema.parse(req.body);

    const study = await Study.findOneAndUpdate(
      { _id: req.params.id, researcherId: req.user._id },
      { $set: parsed },
      { new: true, runValidators: true }
    );

    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    res.status(200).json({ success: true, study });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/studies/:id
export const deleteStudy = async (req, res, next) => {
  try {
    const study = await Study.findOneAndDelete({
      _id: req.params.id,
      researcherId: req.user._id
    });

    if (!study) {
      res.status(404);
      throw new Error('Study not found');
    }

    // Clean up associated tasks when a study is deleted
    await Task.deleteMany({ studyId: study._id });

    res.status(200).json({ success: true, message: 'Study deleted' });
  } catch (err) {
    next(err);
  }
};