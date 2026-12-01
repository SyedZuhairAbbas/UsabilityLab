import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  ChevronUp,
  ChevronDown,
  Trash2,
  Edit3,
  Check,
  X,
  ExternalLink,
  AlertTriangle,
  MousePointerClick,
  ListChecks,
  Loader2
} from 'lucide-react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useToast } from '../context/ToastContext';

const EMPTY_SUBTASK = {
  description: '',
  expectedAction: '',
  possibleError: ''
};

export default function StudyDetailPage() {
  const { studyId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [study, setStudy] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Drawer-style Add Task Builder state
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [taskGoal, setTaskGoal] = useState('');
  const [draftSubtasks, setDraftSubtasks] = useState([{ ...EMPTY_SUBTASK }]);
  const [creatingTask, setCreatingTask] = useState(false);

  // Track which task is currently gliding up/down
  const [movingTaskId, setMovingTaskId] = useState(null);

  // Inline Task Editing state
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskGoal, setEditTaskGoal] = useState('');
  const [editSubtasks, setEditSubtasks] = useState([]);

  const loadStudyAndTasks = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await axios.get(`/api/studies/${studyId}`, {
        withCredentials: true
      });
      setStudy(data.study);
      setTasks(data.tasks || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not load study details';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudyAndTasks();
  }, [studyId]);

  const handleStatusChange = async (newStatus) => {
    try {
      const { data } = await axios.patch(
        `/api/studies/${studyId}`,
        { status: newStatus },
        { withCredentials: true }
      );
      setStudy(data.study);
      toast.success(`Study status set to ${newStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleAddDraftSubtask = () => {
    setDraftSubtasks((prev) => [...prev, { ...EMPTY_SUBTASK }]);
    toast.success(`Subtask step #${draftSubtasks.length + 1} added`);
  };

  const handleRemoveDraftSubtask = (index) => {
    if (draftSubtasks.length === 1) return;
    setDraftSubtasks((prev) => prev.filter((_, i) => i !== index));
    toast.success('Subtask step removed');
  };

  const handleDraftSubtaskChange = (index, field, value) => {
    setDraftSubtasks((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();

    const cleanedSubtasks = draftSubtasks
      .filter((s) => s.description.trim() && s.expectedAction.trim())
      .map((s, idx) => ({
        order: idx + 1,
        description: s.description.trim(),
        expectedAction: s.expectedAction.trim(),
        possibleError: s.possibleError.trim()
      }));

    if (cleanedSubtasks.length === 0) {
      toast.error(
        'Add at least one subtask with both a description and expected action.'
      );
      return;
    }

    try {
      setCreatingTask(true);
      const { data } = await axios.post(
        `/api/studies/${studyId}/tasks`,
        {
          name: taskName.trim(),
          goal: taskGoal.trim(),
          subtasks: cleanedSubtasks
        },
        { withCredentials: true }
      );
      setTasks((prev) => [...prev, data.task]);
      setTaskName('');
      setTaskGoal('');
      setDraftSubtasks([{ ...EMPTY_SUBTASK }]);
      setTaskFormOpen(false);
      toast.success(
        `Task "${data.task.name}" created with ${cleanedSubtasks.length} subtask${
          cleanedSubtasks.length > 1 ? 's' : ''
        }`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally {
      setCreatingTask(false);
    }
  };

  const startEditingTask = (task) => {
    setEditingTaskId(task._id);
    setEditTaskName(task.name);
    setEditTaskGoal(task.goal);
    setEditSubtasks(
      (task.subtasks || []).map((s) => ({
        description: s.description,
        expectedAction: s.expectedAction,
        possibleError: s.possibleError || ''
      }))
    );
  };

  const handleSaveTaskEdit = async (taskId) => {
    const cleanedSubtasks = editSubtasks
      .filter((s) => s.description.trim() && s.expectedAction.trim())
      .map((s, idx) => ({
        order: idx + 1,
        description: s.description.trim(),
        expectedAction: s.expectedAction.trim(),
        possibleError: s.possibleError.trim()
      }));

    if (cleanedSubtasks.length === 0) {
      toast.error('Each task needs at least one subtask with description & action.');
      return;
    }

    try {
      const { data } = await axios.patch(
        `/api/studies/${studyId}/tasks/${taskId}`,
        {
          name: editTaskName.trim(),
          goal: editTaskGoal.trim(),
          subtasks: cleanedSubtasks
        },
        { withCredentials: true }
      );
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? data.task : t))
      );
      setEditingTaskId(null);
      toast.success('Task & subtasks updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`/api/studies/${studyId}/tasks/${taskId}`, {
        withCredentials: true
      });
      const remaining = tasks
        .filter((t) => t._id !== taskId)
        .map((t, idx) => ({ ...t, order: idx + 1 }));
      setTasks(remaining);
      toast.alert('Task removed from sequence');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const handleMoveTask = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= tasks.length) return;

    const movedTask = tasks[index];
    setMovingTaskId(movedTask._id);

    const reordered = [...tasks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const normalized = reordered.map((t, idx) => ({ ...t, order: idx + 1 }));
    setTasks(normalized);

    setTimeout(() => {
      setMovingTaskId(null);
    }, 450);

    try {
      await axios.patch(
        `/api/studies/${studyId}/tasks/reorder`,
        { orderedTaskIds: normalized.map((t) => t._id) },
        { withCredentials: true }
      );
      toast.success(
        `Moved "${movedTask.name}" ${direction < 0 ? 'up' : 'down'} to #${
          targetIndex + 1
        }`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save new task order');
      loadStudyAndTasks();
    }
  };

  return (
    <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000] transition-colors duration-300">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          type="button"
          onClick={() => navigate('/studies')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#005A9C] hover:text-[#1B365D] dark:text-[#FF0000] dark:hover:text-[#BC0202] hover:-translate-x-0.5 transition-transform mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Studies</span>
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-[#005A9C] dark:text-[#FF0000]">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            <span className="text-sm font-medium">Loading study workspace...</span>
          </div>
        ) : error || !study ? (
          <div className="bg-red-50 dark:bg-[#830000]/30 border border-red-200 dark:border-[#FF0000] text-red-700 dark:text-[#FF0000] rounded-2xl p-6 text-sm">
            {error || 'Study not found.'}
          </div>
        ) : (
          <>
            {/* Study Header Card */}
            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-6 shadow-xs mb-6">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-2xl font-bold text-[#1B365D] dark:text-white">
                      {study.title}
                    </h1>
                    <select
                      value={study.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#A0E0EF]/40 text-[#005A9C] border border-[#60C1E5]/60 dark:bg-[#830000]/40 dark:text-[#FF0000] dark:border-[#BC0202] focus:outline-none cursor-pointer"
                    >
                      <option value="draft">Draft</option>
                      <option value="active">Active</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <a
                    href={study.targetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#005A9C] dark:text-[#FF0000] hover:underline"
                  >
                    <span>{study.targetUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  {study.description && (
                    <p className="text-sm text-slate-600 dark:text-neutral-400 mt-3 max-w-3xl leading-relaxed">
                      {study.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setTaskFormOpen((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#830000] dark:to-[#BC0202] dark:hover:from-[#BC0202] dark:hover:to-[#FF0000] text-white text-sm font-semibold shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all duration-200 shrink-0 cursor-pointer"
                >
                  <Plus
                    className={`w-4 h-4 text-[#A0E0EF] dark:text-white transition-transform duration-200 ${
                      taskFormOpen ? 'rotate-45' : ''
                    }`}
                  />
                  <span>{taskFormOpen ? 'Close Drawer' : 'Add Task'}</span>
                </button>
              </div>
            </div>

            {/* Drawer-Style Slide-Down Task Builder */}
            {taskFormOpen && (
              <form
                onSubmit={handleCreateTask}
                className="animate-drawer-down bg-white dark:bg-[#080000] rounded-2xl border-2 border-[#60C1E5] dark:border-[#BC0202] p-6 shadow-xl mb-8 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#830000]/60 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#1B365D] dark:text-white">
                      New Task & Subtask Decomposition
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      Break the participant task into sequential steps, expected actions, and potential errors.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTaskFormOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                      Task Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={taskName}
                      onChange={(e) => setTaskName(e.target.value)}
                      placeholder="e.g., Complete Item Checkout"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                      User Goal / Scenario *
                    </label>
                    <input
                      type="text"
                      required
                      value={taskGoal}
                      onChange={(e) => setTaskGoal(e.target.value)}
                      placeholder="e.g., Add a product to cart and reach order confirmation"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30"
                    />
                  </div>
                </div>

                {/* Subtasks List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#005A9C] dark:text-[#FF0000]">
                      Subtasks (Hierarchical Steps)
                    </span>
                    <button
                      type="button"
                      onClick={handleAddDraftSubtask}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#005A9C] hover:text-[#1B365D] dark:text-[#FF0000] dark:hover:text-[#BC0202] hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Subtask Step</span>
                    </button>
                  </div>

                  {draftSubtasks.map((sub, idx) => (
                    <div
                      key={idx}
                      className="animate-drawer-down p-4 rounded-xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/70 dark:border-[#830000] grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                    >
                      <div className="md:col-span-1 flex items-center gap-2 pt-2">
                        <span className="w-6 h-6 rounded-full bg-[#1B365D] text-[#A0E0EF] dark:bg-[#830000] dark:text-white text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                      </div>

                      <div className="md:col-span-4">
                        <input
                          type="text"
                          value={sub.description}
                          onChange={(e) =>
                            handleDraftSubtaskChange(
                              idx,
                              'description',
                              e.target.value
                            )
                          }
                          placeholder="Step description *"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#050000] border border-slate-200 dark:border-[#830000] text-xs text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000]"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <input
                          type="text"
                          value={sub.expectedAction}
                          onChange={(e) =>
                            handleDraftSubtaskChange(
                              idx,
                              'expectedAction',
                              e.target.value
                            )
                          }
                          placeholder="Expected user action *"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#050000] border border-slate-200 dark:border-[#830000] text-xs text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000]"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <input
                          type="text"
                          value={sub.possibleError}
                          onChange={(e) =>
                            handleDraftSubtaskChange(
                              idx,
                              'possibleError',
                              e.target.value
                            )
                          }
                          placeholder="Possible error (optional)"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#050000] border border-slate-200 dark:border-[#830000] text-xs text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000]"
                        />
                      </div>

                      <div className="md:col-span-1 flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftSubtask(idx)}
                          disabled={draftSubtasks.length === 1}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-[#FF0000] disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setTaskFormOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#830000] text-sm font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-[#830000]/25 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingTask}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1B365D] hover:bg-[#005A9C] dark:bg-[#BC0202] dark:hover:bg-[#FF0000] text-white text-sm font-semibold hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {creatingTask && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Save Task</span>
                  </button>
                </div>
              </form>
            )}

            {/* Task Analysis Sequence */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1B365D] dark:text-white flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-[#005A9C] dark:text-[#FF0000]" />
                  <span>Task Analysis Sequence ({tasks.length})</span>
                </h2>
              </div>

              {tasks.length === 0 ? (
                <div className="bg-white dark:bg-[#080000] border border-dashed border-[#A0E0EF] dark:border-[#830000] rounded-2xl p-10 text-center">
                  <p className="text-sm font-semibold text-[#1B365D] dark:text-white">
                    No tasks defined for this study yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                    Click "Add Task" above to decompose a user workflow into ordered subtasks.
                  </p>
                </div>
              ) : (
                tasks.map((task, idx) => {
                  const isEditing = editingTaskId === task._id;
                  const isMoving = movingTaskId === task._id;

                  return (
                    <div
                      key={task._id}
                      className={`bg-white dark:bg-[#080000] rounded-2xl border p-5 transition-all duration-300 ease-out ${
                        isMoving
                          ? 'scale-[1.015] shadow-xl border-[#005A9C] dark:border-[#FF0000] ring-2 ring-[#60C1E5]/40 dark:ring-[#BC0202]/40'
                          : 'border-[#A0E0EF]/70 dark:border-[#830000] shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 flex-1">
                          <span className="w-8 h-8 rounded-xl bg-[#1B365D] text-[#A0E0EF] dark:bg-[#830000] dark:text-white font-bold text-sm flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-300">
                            {idx + 1}
                          </span>

                          {isEditing ? (
                            <div className="flex-1 space-y-3">
                              <input
                                type="text"
                                value={editTaskName}
                                onChange={(e) => setEditTaskName(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#830000] bg-white dark:bg-[#0a0000] text-sm font-semibold text-[#1B365D] dark:text-white"
                              />
                              <input
                                type="text"
                                value={editTaskGoal}
                                onChange={(e) => setEditTaskGoal(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#830000] bg-white dark:bg-[#0a0000] text-xs text-slate-700 dark:text-neutral-300"
                              />
                              <div className="space-y-2">
                                {editSubtasks.map((st, sIdx) => (
                                  <div
                                    key={sIdx}
                                    className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-[#F4FAFC] dark:bg-[#0f0000] p-2.5 rounded-xl"
                                  >
                                    <input
                                      type="text"
                                      value={st.description}
                                      onChange={(e) =>
                                        setEditSubtasks((prev) =>
                                          prev.map((item, i) =>
                                            i === sIdx
                                              ? { ...item, description: e.target.value }
                                              : item
                                          )
                                        )
                                      }
                                      placeholder="Description"
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#830000] bg-white dark:bg-[#050000] text-xs dark:text-white"
                                    />
                                    <input
                                      type="text"
                                      value={st.expectedAction}
                                      onChange={(e) =>
                                        setEditSubtasks((prev) =>
                                          prev.map((item, i) =>
                                            i === sIdx
                                              ? {
                                                  ...item,
                                                  expectedAction: e.target.value
                                                }
                                              : item
                                          )
                                        )
                                      }
                                      placeholder="Expected action"
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#830000] bg-white dark:bg-[#050000] text-xs dark:text-white"
                                    />
                                    <input
                                      type="text"
                                      value={st.possibleError}
                                      onChange={(e) =>
                                        setEditSubtasks((prev) =>
                                          prev.map((item, i) =>
                                            i === sIdx
                                              ? {
                                                  ...item,
                                                  possibleError: e.target.value
                                                }
                                              : item
                                          )
                                        )
                                      }
                                      placeholder="Possible error"
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#830000] bg-white dark:bg-[#050000] text-xs dark:text-white"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="flex-1">
                              <h3 className="text-base font-bold text-[#1B365D] dark:text-white">
                                {task.name}
                              </h3>
                              <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
                                <span className="font-semibold text-[#005A9C] dark:text-[#FF0000]">
                                  Goal:
                                </span>{' '}
                                {task.goal}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Reorder & Action Controls */}
                        <div className="flex items-center gap-1 shrink-0">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveTaskEdit(task._id)}
                                className="p-1.5 rounded-lg bg-[#005A9C] hover:bg-[#1B365D] dark:bg-[#BC0202] dark:hover:bg-[#FF0000] text-white cursor-pointer"
                                title="Save"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTaskId(null)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-neutral-400 dark:hover:bg-[#830000]/30 cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleMoveTask(idx, -1)}
                                disabled={idx === 0}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#1B365D] hover:bg-[#F4FAFC] dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 active:-translate-y-0.5 transition-all disabled:opacity-25 cursor-pointer"
                                title="Move up"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveTask(idx, 1)}
                                disabled={idx === tasks.length - 1}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#1B365D] hover:bg-[#F4FAFC] dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 active:translate-y-0.5 transition-all disabled:opacity-25 cursor-pointer"
                                title="Move down"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditingTask(task)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#005A9C] hover:bg-[#F4FAFC] dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
                                title="Edit task"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task._id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
                                title="Delete task"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Subtasks Breakdown Rows */}
                      {!isEditing && task.subtasks?.length > 0 && (
                        <div className="mt-4 pl-11 space-y-2">
                          {task.subtasks.map((sub, sIdx) => (
                            <div
                              key={sub._id || sIdx}
                              className="rounded-xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/50 dark:border-[#830000]/70 px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                            >
                              <div className="flex items-start gap-2.5">
                                <span className="font-bold text-[#005A9C] dark:text-[#FF0000]">
                                  {idx + 1}.{sIdx + 1}
                                </span>
                                <div>
                                  <p className="font-semibold text-[#1B365D] dark:text-white">
                                    {sub.description}
                                  </p>
                                  <p className="text-slate-600 dark:text-neutral-400 flex items-center gap-1 mt-0.5">
                                    <MousePointerClick className="w-3 h-3 text-[#005A9C] dark:text-[#FF0000] shrink-0" />
                                    <span>Expected: {sub.expectedAction}</span>
                                  </p>
                                </div>
                              </div>

                              {sub.possibleError && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 dark:bg-[#830000]/40 dark:text-red-200 dark:border-[#BC0202] px-2.5 py-1 rounded-lg shrink-0">
                                  <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-[#FF0000]" />
                                  <span>Risk: {sub.possibleError}</span>
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}