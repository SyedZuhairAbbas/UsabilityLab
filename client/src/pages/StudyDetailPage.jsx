import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  ListChecks,
  CheckCircle2,
  AlertTriangle,
  MousePointerClick,
  Edit3,
  X,
  Check,
  Loader2,
  Copy,
  Play,
  Users,
  Clock,
  Eye,
  Download,
  BarChart3
} from 'lucide-react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useToast } from '../context/ToastContext';

const STATUS_BADGE = {
  draft:
    'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700',
  active:
    'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700',
  completed:
    'bg-sky-100 text-sky-800 border-sky-300 dark:bg-[#830000]/50 dark:text-[#FF6666] dark:border-[#BC0202]',
  in_progress:
    'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700',
  abandoned:
    'bg-slate-200 text-slate-700 border-slate-300 dark:bg-neutral-900 dark:text-neutral-400 dark:border-neutral-700'
};

function formatDuration(totalSeconds = 0) {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function StudyDetailPage() {
  const { studyId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [study, setStudy] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [shareToken, setShareToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedTasks, setExpandedTasks] = useState({});
  const [reordering, setReordering] = useState(false);

  // Add Task Drawer State
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [taskGoal, setTaskGoal] = useState('');
  const [subtasks, setSubtasks] = useState([
    { description: '', expectedAction: '', possibleError: '' }
  ]);
  const [submittingTask, setSubmittingTask] = useState(false);

  // Edit Task Modal State
  const [editingTask, setEditingTask] = useState(null);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskGoal, setEditTaskGoal] = useState('');
  const [editSubtasks, setEditSubtasks] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Quick Add Subtask to Existing Task
  const [addingSubtaskForTaskId, setAddingSubtaskForTaskId] = useState(null);
  const [newSubDesc, setNewSubDesc] = useState('');
  const [newSubAction, setNewSubAction] = useState('');
  const [newSubError, setNewSubError] = useState('');

  // Task Delete Confirmation Modal State
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deletingTask, setDeletingTask] = useState(false);

  // Session Delete & Inspector State
  const [deletingSessionId, setDeletingSessionId] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);

  const loadStudyAndTasks = async () => {
    try {
      setLoading(true);
      const [studyRes, tasksRes, sessionsRes] = await Promise.all([
        axios.get(`/api/studies/${studyId}`, { withCredentials: true }),
        axios.get(`/api/studies/${studyId}/tasks`, { withCredentials: true }),
        axios
          .get(`/api/studies/${studyId}/sessions`, { withCredentials: true })
          .catch(() => ({ data: { shareToken: '', sessions: [] } }))
      ]);

      const fetchedStudy = studyRes.data.study;
      const fetchedTasks = tasksRes.data.tasks || [];
      const fetchedSessions = Array.isArray(sessionsRes.data?.sessions)
        ? sessionsRes.data.sessions
        : Array.isArray(sessionsRes.data?.data)
        ? sessionsRes.data.data
        : [];

      setStudy(fetchedStudy);
      setTasks(fetchedTasks);
      setShareToken(
        sessionsRes.data?.shareToken ||
          sessionsRes.data?.data?.shareToken ||
          fetchedStudy?.shareToken ||
          ''
      );
      setSessions(fetchedSessions);

      const initialExpanded = {};
      fetchedTasks.forEach((t) => {
        initialExpanded[t._id] = true;
      });
      setExpandedTasks(initialExpanded);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load study');
      navigate('/studies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudyAndTasks();
  }, [studyId]);

  const shareUrl = shareToken
    ? `${window.location.origin}/run/${shareToken}`
    : '';

  const handleCopyShareLink = async () => {
    if (!shareToken) {
      toast.error('Share token is not available yet.');
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Participant session link copied!');
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = shareUrl;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
      toast.success('Participant session link copied!');
    }
  };

  const handleLaunchRunner = () => {
    if (!shareToken) {
      toast.error('Share token is not available yet.');
      return;
    }

    if (study?.status !== 'active') {
      toast.error(
        `Study is currently "${study?.status}". Set status to "active" to launch a participant session.`
      );
      return;
    }

    navigate(`/run/${shareToken}`);
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      setDeletingSessionId(sessionId);
      await axios.delete(`/api/studies/${studyId}/sessions/${sessionId}`, {
        withCredentials: true
      });
      setSessions((prev) => prev.filter((s) => s._id !== sessionId));
      if (selectedSession?._id === sessionId) {
        setSelectedSession(null);
      }
      toast.alert('Session deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete session');
    } finally {
      setDeletingSessionId(null);
    }
  };

  const toggleExpand = (taskId) => {
    setExpandedTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const addDraftSubtaskRow = () => {
    setSubtasks((prev) => [
      ...prev,
      { description: '', expectedAction: '', possibleError: '' }
    ]);
  };

  const updateDraftSubtaskRow = (index, field, value) => {
    setSubtasks((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const removeDraftSubtaskRow = (index) => {
    if (subtasks.length === 1) return;
    setSubtasks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    const cleanedSubtasks = subtasks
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
      setSubmittingTask(true);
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
      setExpandedTasks((prev) => ({ ...prev, [data.task._id]: true }));
      setTaskName('');
      setTaskGoal('');
      setSubtasks([{ description: '', expectedAction: '', possibleError: '' }]);
      setShowAddTask(false);
      toast.success('Task and subtasks added to sequence');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally {
      setSubmittingTask(false);
    }
  };

  const openEditTaskModal = (task) => {
    setEditingTask(task);
    setEditTaskName(task.name);
    setEditTaskGoal(task.goal);
    setEditSubtasks(
      (task.subtasks || []).map((s, idx) => ({
        order: idx + 1,
        description: s.description,
        expectedAction: s.expectedAction,
        possibleError: s.possibleError || ''
      }))
    );
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    if (!editingTask) return;

    const validSubtasks = editSubtasks
      .filter((s) => s.description.trim() && s.expectedAction.trim())
      .map((s, idx) => ({
        order: idx + 1,
        description: s.description.trim(),
        expectedAction: s.expectedAction.trim(),
        possibleError: s.possibleError.trim()
      }));

    if (validSubtasks.length === 0) {
      toast.error('At least one valid subtask is required.');
      return;
    }

    try {
      setSavingEdit(true);
      const { data } = await axios.put(
        `/api/studies/${studyId}/tasks/${editingTask._id}`,
        {
          name: editTaskName.trim(),
          goal: editTaskGoal.trim(),
          subtasks: validSubtasks
        },
        { withCredentials: true }
      );

      setTasks((prev) =>
        prev.map((t) => (t._id === editingTask._id ? data.task : t))
      );
      setEditingTask(null);
      toast.success('Task updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickAddSubtask = async (e, task) => {
    e.preventDefault();
    if (!newSubDesc.trim() || !newSubAction.trim()) {
      toast.error('Subtask description and expected action are required.');
      return;
    }

    const updatedSubtasks = [
      ...(task.subtasks || []).map((s, idx) => ({
        order: idx + 1,
        description: s.description,
        expectedAction: s.expectedAction,
        possibleError: s.possibleError || ''
      })),
      {
        order: (task.subtasks?.length || 0) + 1,
        description: newSubDesc.trim(),
        expectedAction: newSubAction.trim(),
        possibleError: newSubError.trim()
      }
    ];

    try {
      const { data } = await axios.put(
        `/api/studies/${studyId}/tasks/${task._id}`,
        { subtasks: updatedSubtasks },
        { withCredentials: true }
      );
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
      setAddingSubtaskForTaskId(null);
      setNewSubDesc('');
      setNewSubAction('');
      setNewSubError('');
      toast.success('Subtask appended');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add subtask');
    }
  };

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;
    try {
      setDeletingTask(true);
      await axios.delete(`/api/studies/${studyId}/tasks/${taskToDelete._id}`, {
        withCredentials: true
      });
      setTasks((prev) => prev.filter((t) => t._id !== taskToDelete._id));
      setTaskToDelete(null);
      toast.alert('Task removed from sequence');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    } finally {
      setDeletingTask(false);
    }
  };

  const handleMoveTask = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tasks.length || reordering) return;

    const reordered = [...tasks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const normalized = reordered.map((t, idx) => ({ ...t, order: idx + 1 }));
    setTasks(normalized);

    try {
      setReordering(true);
      await axios.patch(
        `/api/studies/${studyId}/tasks/reorder`,
        {
          orderedTaskIds: normalized.map((t) => t._id)
        },
        { withCredentials: true }
      );
      toast.success('Task order updated');
    } catch (err) {
      toast.error('Failed to save new task order');
      loadStudyAndTasks();
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000]">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-16 flex items-center justify-center text-[#005A9C] dark:text-[#FF0000]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span className="text-sm font-medium">
            Loading task analysis workspace...
          </span>
        </div>
      </div>
    );
  }

  if (!study) return null;

  // Phase 4 Analytics Computations
  const totalSessionsCount = sessions.length;
  const completedSessionsCount = sessions.filter(
    (s) => s.status === 'completed'
  ).length;

  const allTaskResults = sessions.flatMap((s) => s.taskResults || []);
  const passedTaskResultsCount = allTaskResults.filter(
    (r) => r.success === true || r.status === 'completed'
  ).length;

  const completionRatePct =
    allTaskResults.length > 0
      ? Math.round((passedTaskResultsCount / allTaskResults.length) * 100)
      : 0;

  const totalAllTasksDurationSec = allTaskResults.reduce(
    (sum, r) => sum + (Number(r.durationSeconds) || 0),
    0
  );

  const avgTaskDurationSec =
    allTaskResults.length > 0
      ? Math.round(totalAllTasksDurationSec / allTaskResults.length)
      : 0;

  const totalAllErrorsCount = allTaskResults.reduce(
    (sum, r) => sum + (Number(r.errorCount) || 0),
    0
  );

  const taskAnalytics = tasks.map((task, idx) => {
    const matchingResults = allTaskResults.filter(
      (r) => String(r.taskId) === String(task._id)
    );
    const attempts = matchingResults.length;
    const successes = matchingResults.filter(
      (r) => r.success === true || r.status === 'completed'
    ).length;
    const avgSec =
      attempts > 0
        ? Math.round(
            matchingResults.reduce(
              (sum, r) => sum + (Number(r.durationSeconds) || 0),
              0
            ) / attempts
          )
        : 0;
    const errors = matchingResults.reduce(
      (sum, r) => sum + (Number(r.errorCount) || 0),
      0
    );
    const successRate =
      attempts > 0 ? Math.round((successes / attempts) * 100) : 0;

    return {
      taskId: task._id,
      taskNumber: idx + 1,
      name: task.name,
      attempts,
      successes,
      successRate,
      avgSec,
      errors
    };
  });

  const slugBase = (study.title || 'study')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const handleExportJson = () => {
    if (sessions.length === 0) {
      toast.error('No session data available to export.');
      return;
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      study: {
        id: study._id,
        title: study.title,
        status: study.status,
        targetUrl: study.targetUrl
      },
      summary: {
        totalSessions: totalSessionsCount,
        completedSessions: completedSessionsCount,
        taskPassRatePct: completionRatePct,
        avgTaskDurationSec,
        totalErrors: totalAllErrorsCount
      },
      taskAnalytics,
      sessions
    };

    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `${slugBase || 'usability-study'}-sessions.json`,
      'application/json'
    );
    toast.success('Session report exported as JSON');
  };

  const handleExportCsv = () => {
    if (sessions.length === 0) {
      toast.error('No session data available to export.');
      return;
    }

    const headers = [
      'Session ID',
      'Participant',
      'Session Status',
      'Moderated',
      'Task Order',
      'Task Name',
      'Passed',
      'Duration (sec)',
      'Errors',
      'Notes'
    ];

    const rows = [];

    sessions.forEach((sess) => {
      const results = sess.taskResults || [];
      if (results.length === 0) {
        rows.push([
          sess._id,
          sess.participantIdentifier || '',
          sess.status || 'in_progress',
          sess.moderatorModeUsed ? 'Yes' : 'No',
          '',
          '',
          '',
          0,
          0,
          ''
        ]);
        return;
      }

      results.forEach((res, rIdx) => {
        const taskIdx = tasks.findIndex(
          (t) => String(t._id) === String(res.taskId)
        );
        const matchedTask = taskIdx >= 0 ? tasks[taskIdx] : null;
        const isPass = res.success === true || res.status === 'completed';

        rows.push([
          sess._id,
          sess.participantIdentifier || '',
          sess.status || 'in_progress',
          sess.moderatorModeUsed ? 'Yes' : 'No',
          taskIdx >= 0 ? taskIdx + 1 : rIdx + 1,
          matchedTask ? matchedTask.name : `Task ${rIdx + 1}`,
          isPass ? 'Yes' : 'No',
          Number(res.durationSeconds) || 0,
          Number(res.errorCount) || 0,
          res.notes || ''
        ]);
      });
    });

    const csvString = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(','))
    ].join('\n');

    triggerFileDownload(
      csvString,
      `${slugBase || 'usability-study'}-sessions.csv`,
      'text/csv;charset=utf-8;'
    );
    toast.success('Session data exported as CSV');
  };

  return (
    <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000] transition-colors duration-300 pb-16">
      <Navbar />

      <main className="animate-page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => navigate('/studies')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#005A9C] dark:text-[#FF0000] hover:underline mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Studies</span>
        </button>

        {/* Study Header Card */}
        <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold text-[#1B365D] dark:text-white">
                  {study.title}
                </h1>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border capitalize ${
                    STATUS_BADGE[study.status] || STATUS_BADGE.draft
                  }`}
                >
                  {study.status}
                </span>
              </div>

              <a
                href={study.targetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#005A9C] dark:text-[#FF0000] hover:underline mt-2 break-all"
              >
                <span>{study.targetUrl}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>

              {study.description && (
                <p className="text-sm text-slate-600 dark:text-neutral-300 mt-3 leading-relaxed">
                  {study.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAddTask((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#830000] dark:to-[#BC0202] dark:hover:from-[#BC0202] dark:hover:to-[#FF0000] text-white text-sm font-semibold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddTask ? 'Close Task Builder' : 'Add Task'}</span>
            </button>
          </div>
        </div>

        {/* Participant Session Launcher Bar */}
        <div className="mt-4 bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] px-5 py-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#005A9C] dark:text-[#FF0000]">
              Participant Session Runner Link
            </p>
            <p className="text-xs sm:text-sm font-mono text-slate-700 dark:text-neutral-300 truncate mt-0.5">
              {shareUrl || 'Generating link...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#60C1E5]/70 dark:border-[#830000] bg-[#F4FAFC] dark:bg-[#0f0000] text-xs font-bold text-[#1B365D] dark:text-neutral-200 hover:bg-[#A0E0EF]/30 dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000]" />
              <span>Copy Share Link</span>
            </button>

            <button
              type="button"
              onClick={handleLaunchRunner}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#005A9C] to-[#0070C0] dark:from-[#BC0202] dark:to-[#FF0000] text-white text-xs font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Launch Session Runner</span>
            </button>
          </div>
        </div>

        {/* Collapsible Add Task & Subtasks Builder */}
        {showAddTask && (
          <form
            onSubmit={handleCreateTask}
            className="animate-drawer-down mt-6 bg-white dark:bg-[#080000] rounded-2xl border-2 border-[#60C1E5] dark:border-[#BC0202] p-6 shadow-md space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#830000]/60 pb-3">
              <h2 className="text-lg font-bold text-[#1B365D] dark:text-white">
                New Evaluation Task &amp; Subtasks
              </h2>
              <button
                type="button"
                onClick={() => setShowAddTask(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-neutral-300 mb-1.5">
                  Task Name *
                </label>
                <input
                  type="text"
                  required
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="e.g., Complete Checkout as Guest"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF] dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-neutral-300 mb-1.5">
                  User Scenario / Goal *
                </label>
                <input
                  type="text"
                  required
                  value={taskGoal}
                  onChange={(e) => setTaskGoal(e.target.value)}
                  placeholder="e.g., Add an item to cart and reach order confirmation"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF] dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000]"
                />
              </div>
            </div>

            {/* Subtasks Builder */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-neutral-300">
                  Subtasks (Hierarchical Breakdown) *
                </label>
                <button
                  type="button"
                  onClick={addDraftSubtaskRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#005A9C] dark:text-[#FF0000] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Subtask Step</span>
                </button>
              </div>

              {subtasks.map((row, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF]/60 dark:border-[#830000]/70 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#005A9C] dark:text-[#FF0000]">
                      Subtask #{idx + 1}
                    </span>
                    {subtasks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDraftSubtaskRow(idx)}
                        className="text-xs text-red-600 dark:text-[#FF4D4D] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={row.description}
                      onChange={(e) =>
                        updateDraftSubtaskRow(idx, 'description', e.target.value)
                      }
                      placeholder="Step description (e.g., Click Cart icon)"
                      className="px-3 py-2 rounded-lg bg-white dark:bg-[#0d0000] border border-slate-200 dark:border-[#830000]/60 text-xs text-[#1B365D] dark:text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={row.expectedAction}
                      onChange={(e) =>
                        updateDraftSubtaskRow(
                          idx,
                          'expectedAction',
                          e.target.value
                        )
                      }
                      placeholder="Expected action (e.g., Drawer opens)"
                      className="px-3 py-2 rounded-lg bg-white dark:bg-[#0d0000] border border-slate-200 dark:border-[#830000]/60 text-xs text-[#1B365D] dark:text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={row.possibleError}
                      onChange={(e) =>
                        updateDraftSubtaskRow(
                          idx,
                          'possibleError',
                          e.target.value
                        )
                      }
                      placeholder="Possible error (optional)"
                      className="px-3 py-2 rounded-lg bg-white dark:bg-[#0d0000] border border-slate-200 dark:border-[#830000]/60 text-xs text-[#1B365D] dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddTask(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-sm font-medium text-slate-600 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingTask}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#005A9C] hover:bg-[#0070C0] dark:bg-[#BC0202] dark:hover:bg-[#FF0000] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {submittingTask && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Task</span>
              </button>
            </div>
          </form>
        )}

        {/* Task Sequence List */}
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1B365D] dark:text-white flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-[#005A9C] dark:text-[#FF0000]" />
              <span>Task Analysis Sequence ({tasks.length})</span>
            </h2>
            {tasks.length > 1 && (
              <span className="text-xs text-slate-500 dark:text-neutral-400">
                Use arrows to reorder evaluation flow
              </span>
            )}
          </div>

          {tasks.length === 0 ? (
            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-dashed border-[#60C1E5] dark:border-[#830000] p-10 text-center">
              <p className="text-sm font-semibold text-[#1B365D] dark:text-white">
                No tasks defined for this study yet
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                Click &ldquo;Add Task&rdquo; above to break down user goals into
                trackable subtasks.
              </p>
            </div>
          ) : (
            tasks.map((task, index) => {
              const isExpanded = !!expandedTasks[task._id];

              return (
                <div
                  key={task._id}
                  className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] overflow-hidden shadow-xs transition-all duration-200"
                >
                  {/* Task Row Header */}
                  <div className="p-5 flex items-start justify-between gap-4 bg-[#F4FAFC]/60 dark:bg-[#0d0000]/70">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleExpand(task._id)}
                        className="mt-0.5 p-1 rounded-lg text-slate-500 hover:bg-white dark:hover:bg-[#830000]/30 cursor-pointer"
                        aria-label="Toggle subtasks"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#A0E0EF]/50 text-[#005A9C] dark:bg-[#830000]/50 dark:text-[#FF6666]">
                            Task {index + 1}
                          </span>
                          <h3 className="text-base font-bold text-[#1B365D] dark:text-white">
                            {task.name}
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-300 mt-1">
                          <span className="font-semibold text-[#005A9C] dark:text-[#FF0000]">
                            Goal:
                          </span>{' '}
                          {task.goal}
                        </p>
                      </div>
                    </div>

                    {/* Reorder & Action Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0 || reordering}
                        onClick={() => handleMoveTask(index, 'up')}
                        title="Move up"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#005A9C] dark:hover:text-[#FF0000] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === tasks.length - 1 || reordering}
                        onClick={() => handleMoveTask(index, 'down')}
                        title="Move down"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#005A9C] dark:hover:text-[#FF0000] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditTaskModal(task)}
                        title="Edit task"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#005A9C] dark:hover:text-[#FF0000] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskToDelete(task)}
                        title="Delete task"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-[#FF4D4D] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Subtasks List */}
                  {isExpanded && (
                    <div className="p-5 pt-3 space-y-2.5 border-t border-slate-100 dark:border-[#830000]/50">
                      {(task.subtasks || []).map((sub, sIdx) => (
                        <div
                          key={sub._id || sIdx}
                          className="p-3.5 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF]/50 dark:border-[#830000]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000] shrink-0" />
                              <span className="text-xs font-bold text-[#1B365D] dark:text-white">
                                {index + 1}.{sIdx + 1} {sub.description}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-5 text-xs text-slate-600 dark:text-neutral-400">
                              <span className="inline-flex items-center gap-1">
                                <MousePointerClick className="w-3 h-3 text-[#60C1E5] dark:text-[#BC0202]" />
                                Expected: {sub.expectedAction}
                              </span>
                              {sub.possibleError && (
                                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-[#FF6666]">
                                  <AlertTriangle className="w-3 h-3" />
                                  Risk: {sub.possibleError}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Inline Quick-Add Subtask */}
                      {addingSubtaskForTaskId === task._id ? (
                        <form
                          onSubmit={(e) => handleQuickAddSubtask(e, task)}
                          className="p-3.5 rounded-xl bg-white dark:bg-[#0d0000] border border-[#60C1E5] dark:border-[#BC0202] space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              required
                              value={newSubDesc}
                              onChange={(e) => setNewSubDesc(e.target.value)}
                              placeholder="Subtask description"
                              className="px-3 py-1.5 rounded-lg bg-[#F4FAFC] dark:bg-[#050000] border border-slate-200 dark:border-[#830000]/60 text-xs dark:text-white"
                            />
                            <input
                              type="text"
                              required
                              value={newSubAction}
                              onChange={(e) => setNewSubAction(e.target.value)}
                              placeholder="Expected action"
                              className="px-3 py-1.5 rounded-lg bg-[#F4FAFC] dark:bg-[#050000] border border-slate-200 dark:border-[#830000]/60 text-xs dark:text-white"
                            />
                            <input
                              type="text"
                              value={newSubError}
                              onChange={(e) => setNewSubError(e.target.value)}
                              placeholder="Possible error (optional)"
                              className="px-3 py-1.5 rounded-lg bg-[#F4FAFC] dark:bg-[#050000] border border-slate-200 dark:border-[#830000]/60 text-xs dark:text-white"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setAddingSubtaskForTaskId(null)}
                              className="px-2.5 py-1 text-xs text-slate-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#005A9C] dark:bg-[#BC0202] text-white text-xs font-semibold cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Add
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingSubtaskForTaskId(task._id);
                            setNewSubDesc('');
                            setNewSubAction('');
                            setNewSubError('');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#005A9C] dark:text-[#FF0000] hover:underline pt-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add another subtask</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Phase 4: Usability Analytics & Export Controls */}
        <section className="mt-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1B365D] dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#005A9C] dark:text-[#FF0000]" />
                <span>Usability Analytics &amp; Metrics</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                {completedSessionsCount} completed of {totalSessionsCount} total{' '}
                {totalSessionsCount === 1 ? 'session' : 'sessions'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={sessions.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#60C1E5]/70 dark:border-[#830000] bg-white dark:bg-[#080000] text-xs font-bold text-[#1B365D] dark:text-neutral-200 hover:bg-[#F4FAFC] dark:hover:bg-[#830000]/30 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000]" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                disabled={sessions.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#60C1E5]/70 dark:border-[#830000] bg-white dark:bg-[#080000] text-xs font-bold text-[#1B365D] dark:text-neutral-200 hover:bg-[#F4FAFC] dark:hover:bg-[#830000]/30 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000]" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Task Pass Rate
              </p>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {allTaskResults.length > 0 ? `${completionRatePct}%` : '—'}
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                {passedTaskResultsCount}/{allTaskResults.length} task attempts
                passed
              </p>
            </div>

            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Avg Task Time
              </p>
              <p className="text-2xl font-extrabold font-mono text-[#1B365D] dark:text-white mt-1">
                {allTaskResults.length > 0
                  ? formatDuration(avgTaskDurationSec)
                  : '00:00'}
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                Total logged: {formatDuration(totalAllTasksDurationSec)}
              </p>
            </div>

            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Total Errors
              </p>
              <p className="text-2xl font-extrabold text-red-600 dark:text-[#FF4D4D] mt-1">
                {totalAllErrorsCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                Across {allTaskResults.length} recorded task runs
              </p>
            </div>

            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Participants
              </p>
              <p className="text-2xl font-extrabold text-[#005A9C] dark:text-[#FF6666] mt-1">
                {totalSessionsCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                {completedSessionsCount} finished evaluations
              </p>
            </div>
          </div>

          {taskAnalytics.length > 0 && (
            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 sm:p-5 shadow-xs space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Per-Task Performance Breakdown
              </p>
              <div className="divide-y divide-slate-100 dark:divide-[#830000]/50">
                {taskAnalytics.map((item) => (
                  <div
                    key={item.taskId}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1B365D] dark:text-white truncate">
                        Task {item.taskNumber}: {item.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400">
                        {item.attempts === 0
                          ? 'No attempts recorded yet'
                          : `${item.successes}/${item.attempts} passed (${item.successRate}%)`}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
                      <span className="font-mono text-slate-700 dark:text-neutral-200">
                        Avg {formatDuration(item.avgSec)}
                      </span>
                      <span className="text-red-600 dark:text-[#FF4D4D]">
                        {item.errors} {item.errors === 1 ? 'error' : 'errors'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Recorded Participant Sessions Panel */}
        <section className="mt-10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1B365D] dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#005A9C] dark:text-[#FF0000]" />
              <span>Recorded Participant Sessions ({sessions.length})</span>
            </h2>
            <span className="text-xs text-slate-500 dark:text-neutral-400">
              Live &amp; completed evaluation runs
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-dashed border-[#60C1E5] dark:border-[#830000] p-8 text-center">
              <p className="text-sm font-semibold text-[#1B365D] dark:text-white">
                No participant sessions recorded yet
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                Share the session link above or click &ldquo;Launch Session
                Runner&rdquo; to log participant task timings and errors.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((sess) => {
                const results = sess.taskResults || [];
                const passedCount = results.filter((r) => r.success).length;
                const totalDuration = results.reduce(
                  (sum, r) => sum + (r.durationSeconds || 0),
                  0
                );
                const totalErrors = results.reduce(
                  (sum, r) => sum + (r.errorCount || 0),
                  0
                );

                return (
                  <div
                    key={sess._id}
                    className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-bold text-[#1B365D] dark:text-white">
                          {sess.participantIdentifier}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border capitalize ${
                            STATUS_BADGE[sess.status] ||
                            STATUS_BADGE.in_progress
                          }`}
                        >
                          {(sess.status || 'in_progress').replace('_', ' ')}
                        </span>
                        {sess.moderatorModeUsed && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#A0E0EF]/40 text-[#005A9C] dark:bg-[#830000]/40 dark:text-[#FF6666]">
                            Moderated
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-neutral-300">
                        <span>
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            {passedCount}
                          </strong>
                          /{tasks.length || results.length} tasks passed
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000]" />
                          {formatDuration(totalDuration)}
                        </span>
                        <span>
                          <strong className="text-red-600 dark:text-[#FF4D4D]">
                            {totalErrors}
                          </strong>{' '}
                          {totalErrors === 1 ? 'error' : 'errors'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <button
                        type="button"
                        onClick={() => setSelectedSession(sess)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#60C1E5]/70 dark:border-[#830000] bg-[#F4FAFC] dark:bg-[#0f0000] text-xs font-semibold text-[#1B365D] dark:text-neutral-200 hover:bg-[#A0E0EF]/30 dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000]" />
                        <span>Inspect</span>
                      </button>

                      <button
                        type="button"
                        disabled={deletingSessionId === sess._id}
                        onClick={() => handleDeleteSession(sess._id)}
                        title="Delete session"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#830000] text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-red-50 hover:text-red-600 hover:border-red-300 dark:hover:bg-[#2a0000] dark:hover:text-[#FF4D4D] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {deletingSessionId === sess._id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Phase 4: Participant Session Inspector Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="animate-mac-modal bg-white dark:bg-[#080000] border border-[#A0E0EF] dark:border-[#BC0202] rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-[#830000]/60 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-bold text-[#1B365D] dark:text-white">
                    Session Details: {selectedSession.participantIdentifier}
                  </h3>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border capitalize ${
                      STATUS_BADGE[selectedSession.status] ||
                      STATUS_BADGE.in_progress
                    }`}
                  >
                    {(selectedSession.status || 'in_progress').replace(
                      '_',
                      ' '
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                  Started:{' '}
                  {selectedSession.createdAt
                    ? new Date(selectedSession.createdAt).toLocaleString()
                    : 'N/A'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {(selectedSession.taskResults || []).length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-neutral-400 py-6 text-center">
                  No task results recorded for this session yet.
                </p>
              ) : (
                (selectedSession.taskResults || []).map((res, idx) => {
                  const matchedTask = tasks.find(
                    (t) => String(t._id) === String(res.taskId)
                  );
                  const isPass =
                    res.success === true || res.status === 'completed';

                  return (
                    <div
                      key={res._id || idx}
                      className="p-4 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF]/60 dark:border-[#830000]/60 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#1B365D] dark:text-white">
                          {matchedTask ? matchedTask.name : `Task ${idx + 1}`}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            isPass
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : 'bg-red-100 text-red-700 dark:bg-[#830000]/50 dark:text-[#FF6666]'
                          }`}
                        >
                          {isPass ? 'Passed' : 'Failed / Skipped'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-neutral-300">
                        <span className="font-mono">
                          Duration: {formatDuration(res.durationSeconds || 0)}
                        </span>
                        <span>Errors: {res.errorCount || 0}</span>
                      </div>

                      {res.notes && (
                        <p className="text-xs text-slate-700 dark:text-neutral-300 bg-white dark:bg-[#0d0000] p-2.5 rounded-lg border border-slate-200/70 dark:border-[#830000]/40">
                          <span className="font-semibold text-[#005A9C] dark:text-[#FF6666]">
                            Notes:{' '}
                          </span>
                          {res.notes}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="px-4 py-2 rounded-xl bg-[#1B365D] dark:bg-[#BC0202] text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleUpdateTask}
            className="animate-mac-modal bg-white dark:bg-[#080000] border border-[#A0E0EF] dark:border-[#BC0202] rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B365D] dark:text-white">
                Edit Task &amp; Subtasks
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-neutral-400 mb-1">
                  Task Name
                </label>
                <input
                  type="text"
                  required
                  value={editTaskName}
                  onChange={(e) => setEditTaskName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF] dark:border-[#830000] text-sm dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-neutral-400 mb-1">
                  Goal
                </label>
                <input
                  type="text"
                  required
                  value={editTaskGoal}
                  onChange={(e) => setEditTaskGoal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF] dark:border-[#830000] text-sm dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {editSubtasks.map((st, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#F4FAFC] dark:bg-[#050000] border border-[#A0E0EF]/60 dark:border-[#830000]/60 grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  <input
                    type="text"
                    required
                    value={st.description}
                    onChange={(e) =>
                      setEditSubtasks((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, description: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Description"
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0d0000] border border-slate-200 dark:border-[#830000]/60 text-xs dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={st.expectedAction}
                    onChange={(e) =>
                      setEditSubtasks((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, expectedAction: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Expected action"
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0d0000] border border-slate-200 dark:border-[#830000]/60 text-xs dark:text-white"
                  />
                  <input
                    type="text"
                    value={st.possibleError}
                    onChange={(e) =>
                      setEditSubtasks((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, possibleError: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Possible error"
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0d0000] border border-slate-200 dark:border-[#830000]/60 text-xs dark:text-white"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 rounded-xl bg-[#005A9C] dark:bg-[#BC0202] text-white text-xs font-semibold cursor-pointer"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Task Confirmation Modal */}
      {taskToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="animate-mac-modal bg-white dark:bg-[#080000] border border-red-200 dark:border-[#BC0202] rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#1B365D] dark:text-white">
              Delete Task?
            </h3>
            <p className="text-sm text-slate-600 dark:text-neutral-300 mt-2">
              Remove{' '}
              <span className="font-semibold">
                &ldquo;{taskToDelete.name}&rdquo;
              </span>{' '}
              and its subtasks from this study?
            </p>
            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setTaskToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-sm font-medium text-slate-600 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingTask}
                onClick={confirmDeleteTask}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 dark:bg-[#BC0202] dark:hover:bg-[#FF0000] text-white text-sm font-semibold cursor-pointer"
              >
                {deletingTask ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}