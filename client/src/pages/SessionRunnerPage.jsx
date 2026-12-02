import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FlaskConical,
  ExternalLink,
  Play,
  CheckCircle2,
  XCircle,
  SkipForward,
  AlertTriangle,
  Clock,
  MousePointerClick,
  ArrowRight,
  RotateCcw,
  Loader2,
  ShieldAlert
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

function formatSeconds(totalSec) {
  const safeSec = Math.max(0, Number(totalSec) || 0);
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function SessionRunnerPage() {
  const { shareToken } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [study, setStudy] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [blockMessage, setBlockMessage] = useState('');
  const [moderatorModeUsed] = useState(false);

  // Session lifecycle: 'intro' | 'running' | 'finished'
  const [stage, setStage] = useState('intro');
  const [participantAlias, setParticipantAlias] = useState('');
  const [starting, setStarting] = useState(false);
  const [session, setSession] = useState(null);

  // Active Task Tracking
  const [currentTaskIdx, setCurrentTaskIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [subtaskStates, setSubtaskStates] = useState({});
  const [manualErrors, setManualErrors] = useState(0);
  const [taskNotes, setTaskNotes] = useState('');
  const [submittingTask, setSubmittingTask] = useState(false);
  const [taskStartedAt, setTaskStartedAt] = useState(null);

  const timerRef = useRef(null);

  useEffect(() => {
    const loadPublicStudy = async () => {
      try {
        setLoading(true);
        setBlockMessage('');
        const { data } = await axios.get(`/api/sessions/public/${shareToken}`);
        setStudy(data.study);
        setTasks(data.tasks || []);
      } catch (err) {
        setBlockMessage(
          err.response?.data?.message ||
            'Unable to load this usability evaluation session.'
        );
      } finally {
        setLoading(false);
      }
    };
    loadPublicStudy();
  }, [shareToken]);

  // Live per-task timer while running
  useEffect(() => {
    if (stage !== 'running') {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage, currentTaskIdx]);

  const initializeTaskTracker = (task) => {
    setElapsedSec(0);
    setManualErrors(0);
    setTaskNotes('');
    setTaskStartedAt(new Date());
    const initialMap = {};
    (task?.subtasks || []).forEach((st, idx) => {
      const key = st._id || `sub-${idx}`;
      initialMap[key] = 'pending'; // 'pending' | 'completed' | 'error'
    });
    setSubtaskStates(initialMap);
  };

  const handleStartSession = async (e) => {
    e.preventDefault();
    const trimmedAlias = participantAlias.trim();
    if (!trimmedAlias) {
      toast.error('Enter a participant ID or alias to begin.');
      return;
    }

    if (tasks.length === 0) {
      toast.error('This study has no tasks configured yet.');
      return;
    }

    try {
      setStarting(true);
      const { data } = await axios.post(
        `/api/sessions/public/${shareToken}/start`,
        {
          participantIdentifier: trimmedAlias,
          moderatorModeUsed
        }
      );
      setSession(data.session);
      setCurrentTaskIdx(0);
      initializeTaskTracker(tasks[0]);
      setStage('running');
      toast.success(`Session started for ${trimmedAlias}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start session');
    } finally {
      setStarting(false);
    }
  };

  const setSubtaskOutcome = (key, outcome) => {
    setSubtaskStates((prev) => ({
      ...prev,
      [key]: prev[key] === outcome ? 'pending' : outcome
    }));
  };

  const currentTask = tasks[currentTaskIdx] || null;

  const subtaskErrorCount = Object.values(subtaskStates).filter(
    (v) => v === 'error'
  ).length;
  const totalTaskErrors = subtaskErrorCount + manualErrors;

  const handleCompleteCurrentTask = async (outcomeStatus) => {
    if (!currentTask || !session?._id) {
      toast.error('Active session ID is missing. Restart the session to record results.');
      return;
    }

    const isFinalTask = currentTaskIdx === tasks.length - 1;
    const now = new Date();
    const safeStart = taskStartedAt || new Date(now.getTime() - elapsedSec * 1000);
    const previousResultsSec = (session.taskResults || []).reduce(
      (sum, r) => sum + (r.durationSeconds || 0),
      0
    );

    try {
      setSubmittingTask(true);
      const { data } = await axios.patch(
        `/api/sessions/public/${session._id}/task`,
        {
          taskId: currentTask._id,
          startTime: safeStart.toISOString(),
          endTime: now.toISOString(),
          durationSeconds: elapsedSec,
          success: outcomeStatus === 'completed',
          errorCount: totalTaskErrors,
          moderatorLogged: Boolean(moderatorModeUsed),
          notes: taskNotes,
          isFinalTask,
          totalDurationSeconds: previousResultsSec + elapsedSec
        }
      );

      setSession(data.session);

      if (outcomeStatus === 'completed') {
        toast.success(`Task ${currentTaskIdx + 1} recorded as completed`);
      } else if (outcomeStatus === 'failed') {
        toast.alert(`Task ${currentTaskIdx + 1} recorded as failed`);
      } else {
        toast.alert(`Task ${currentTaskIdx + 1} skipped`);
      }

      if (isFinalTask) {
        setStage('finished');
      } else {
        const nextIdx = currentTaskIdx + 1;
        setCurrentTaskIdx(nextIdx);
        initializeTaskTracker(tasks[nextIdx]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task result');
    } finally {
      setSubmittingTask(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000] flex items-center justify-center text-[#005A9C] dark:text-[#FF0000]">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span className="text-sm font-semibold">Preparing evaluation session...</span>
      </div>
    );
  }

  if (blockMessage || !study) {
    return (
      <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000] flex items-center justify-center p-4">
        <div className="animate-mac-modal max-w-md w-full bg-white dark:bg-[#080000] rounded-2xl border-2 border-red-200 dark:border-[#BC0202] p-7 text-center shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-[#830000]/40 text-red-600 dark:text-[#FF0000] flex items-center justify-center mx-auto mb-3">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#1B365D] dark:text-white">
            Session Unavailable
          </h1>
          <p className="text-sm text-slate-600 dark:text-neutral-300 mt-2 leading-relaxed">
            {blockMessage}
          </p>
          <button
            type="button"
            onClick={() => navigate('/studies')}
            className="mt-5 px-4 py-2 rounded-xl bg-[#1B365D] dark:bg-[#BC0202] text-white text-xs font-semibold cursor-pointer"
          >
            Back to Researcher Dashboard
          </button>
        </div>
      </div>
    );
  }

  const participantLabel =
    session?.participantIdentifier || session?.participantAlias || participantAlias;
  const savedTaskResults = session?.taskResults || [];
  const passedTasksCount = savedTaskResults.filter(
    (r) => r.success === true || r.status === 'completed'
  ).length;
  const totalRecordedSeconds = savedTaskResults.reduce(
    (sum, r) => sum + (r.durationSeconds || 0),
    0
  );
  const totalRecordedErrors = savedTaskResults.reduce(
    (sum, r) => sum + (r.errorCount || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000] transition-colors duration-300 pb-12">
      {/* Minimal Runner Top Bar */}
      <header className="bg-white/90 dark:bg-[#000000]/95 backdrop-blur-md border-b border-[#A0E0EF]/60 dark:border-[#830000]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between pr-24">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#1B365D] to-[#005A9C] dark:from-[#830000] dark:to-[#FF0000] flex items-center justify-center">
              <FlaskConical className="w-4 h-4 text-[#A0E0EF] dark:text-white" />
            </div>
            <div>
              <span className="font-bold text-sm text-[#1B365D] dark:text-white block leading-none">
                UsabilityLab Runner
              </span>
              <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                {study.title}
              </span>
            </div>
          </div>

          {stage === 'running' && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#A0E0EF]/40 text-[#005A9C] dark:bg-[#830000]/40 dark:text-[#FF0000]">
                {participantLabel}
              </span>
              <div className="flex items-center gap-1.5 font-mono text-sm font-bold px-3 py-1 rounded-xl bg-[#1B365D] text-[#A0E0EF] dark:bg-[#830000] dark:text-white">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatSeconds(elapsedSec)}</span>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
        {/* STAGE 1: INTRO & PARTICIPANT ONBOARDING */}
        {stage === 'intro' && (
          <div className="animate-mac-modal bg-white dark:bg-[#080000] rounded-3xl border border-[#A0E0EF]/70 dark:border-[#830000] p-6 sm:p-8 shadow-xl">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#A0E0EF]/40 text-[#005A9C] dark:bg-[#830000]/40 dark:text-[#FF0000] mb-3">
              Participant Evaluation Session
            </span>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#1B365D] dark:text-white">
              {study.title}
            </h1>

            {study.description && (
              <p className="text-sm text-slate-600 dark:text-neutral-300 mt-3 leading-relaxed">
                {study.description}
              </p>
            )}

            <div className="mt-5 p-4 rounded-2xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/70 dark:border-[#830000] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Target Interface Under Test
                </p>
                <p className="text-sm font-semibold text-[#1B365D] dark:text-white break-all mt-0.5">
                  {study.targetUrl}
                </p>
              </div>
              <a
                href={study.targetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#050000] border border-[#60C1E5] dark:border-[#BC0202] text-xs font-bold text-[#005A9C] dark:text-[#FF0000] hover:shadow-sm shrink-0"
              >
                <span>Open Target Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <form onSubmit={handleStartSession} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                  Participant ID or Alias *
                </label>
                <input
                  type="text"
                  required
                  value={participantAlias}
                  onChange={(e) => setParticipantAlias(e.target.value)}
                  placeholder="e.g., P-01 or Participant A"
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                  {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} queued in this evaluation
                </span>

                <button
                  type="submit"
                  disabled={starting || tasks.length === 0}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#830000] dark:to-[#BC0202] dark:hover:from-[#BC0202] dark:hover:to-[#FF0000] text-white text-sm font-bold shadow-md hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  {starting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  <span>Begin Evaluation</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STAGE 2: LIVE TASK & SUBTASK RUNNER */}
        {stage === 'running' && currentTask && (
          <div key={currentTask._id} className="animate-page-enter space-y-6">
            {/* Progress Bar */}
            <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-[#005A9C] dark:text-[#FF0000]">
                  Task {currentTaskIdx + 1} of {tasks.length}
                </span>
                <span className="text-slate-500 dark:text-neutral-400">
                  {Math.round(((currentTaskIdx + 1) / tasks.length) * 100)}% through sequence
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-neutral-900 overflow-hidden">
                <div
                  style={{
                    width: `${((currentTaskIdx + 1) / tasks.length) * 100}%`
                  }}
                  className="h-full bg-gradient-to-r from-[#005A9C] to-[#60C1E5] dark:from-[#830000] dark:to-[#FF0000] transition-all duration-300"
                />
              </div>
            </div>

            {/* Active Task Card */}
            <div className="bg-white dark:bg-[#080000] rounded-3xl border border-[#A0E0EF]/70 dark:border-[#830000] p-6 sm:p-8 shadow-lg">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-[#830000]/60">
                <div>
                  <h2 className="text-xl font-bold text-[#1B365D] dark:text-white">
                    {currentTask.name}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1">
                    <span className="font-bold text-[#005A9C] dark:text-[#FF0000]">
                      Scenario Goal:
                    </span>{' '}
                    {currentTask.goal}
                  </p>
                </div>

                <a
                  href={study.targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#60C1E5]/70 dark:border-[#BC0202] text-xs font-bold text-[#005A9C] dark:text-[#FF0000] shrink-0"
                >
                  <span>Target Interface</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Subtasks Checklist & Step Error Logger */}
              <div className="mt-6 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Subtask Steps — Mark each step as Done or Error Encountered
                </p>

                {(currentTask.subtasks || []).map((st, idx) => {
                  const key = st._id || `sub-${idx}`;
                  const state = subtaskStates[key] || 'pending';

                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-2xl border transition-all ${
                        state === 'completed'
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400'
                          : state === 'error'
                          ? 'bg-red-50/80 dark:bg-[#2a0000] border-red-400 dark:border-[#FF0000]'
                          : 'bg-[#F4FAFC] dark:bg-[#0f0000] border-[#A0E0EF]/60 dark:border-[#830000]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-[#005A9C] dark:text-[#FF0000]">
                              Step {idx + 1}
                            </span>
                            <p className="text-sm font-bold text-[#1B365D] dark:text-white">
                              {st.description}
                            </p>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-neutral-400 flex items-center gap-1">
                            <MousePointerClick className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000] shrink-0" />
                            <span>Expected: {st.expectedAction}</span>
                          </p>
                          {st.possibleError && (
                            <p className="text-xs text-amber-700 dark:text-red-300 flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Watch for: {st.possibleError}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSubtaskOutcome(key, 'completed')}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              state === 'completed'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white dark:bg-[#050000] text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700 hover:border-emerald-500'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Done</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSubtaskOutcome(key, 'error')}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              state === 'error'
                                ? 'bg-red-600 dark:bg-[#FF0000] text-white border-red-600 dark:border-[#FF0000]'
                                : 'bg-white dark:bg-[#050000] text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700 hover:border-red-500'
                            }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Error</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Additional Error Counter & Observation Notes */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 border-t border-slate-100 dark:border-[#830000]/60">
                <div className="p-4 rounded-2xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/60 dark:border-[#830000] flex flex-col justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Total Errors Logged
                  </span>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-2xl font-extrabold text-red-600 dark:text-[#FF0000]">
                      {totalTaskErrors}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setManualErrors((prev) => Math.max(0, prev - 1))
                        }
                        className="w-8 h-8 rounded-lg bg-white dark:bg-[#050000] border border-slate-200 dark:border-[#830000] font-bold text-sm dark:text-white cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => setManualErrors((prev) => prev + 1)}
                        className="px-2.5 h-8 rounded-lg bg-red-600 dark:bg-[#BC0202] text-white font-bold text-xs cursor-pointer"
                      >
                        + Error
                      </button>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1.5">
                    Observation / Think-Aloud Notes
                  </label>
                  <textarea
                    rows={2}
                    value={taskNotes}
                    onChange={(e) => setTaskNotes(e.target.value)}
                    placeholder="Record hesitation points, participant feedback, or UI confusion..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000]"
                  />
                </div>
              </div>

              {/* Task Outcome Actions */}
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-[#830000]/60 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={submittingTask}
                  onClick={() => handleCompleteCurrentTask('skipped')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>Skip Task</span>
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submittingTask}
                    onClick={() => handleCompleteCurrentTask('failed')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 dark:bg-[#830000] dark:hover:bg-[#BC0202] text-white text-xs font-bold cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Mark Task Failed</span>
                  </button>

                  <button
                    type="button"
                    disabled={submittingTask}
                    onClick={() => handleCompleteCurrentTask('completed')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#BC0202] dark:to-[#FF0000] text-white text-xs sm:text-sm font-bold shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    {submittingTask ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>
                      {currentTaskIdx === tasks.length - 1
                        ? 'Complete & Finish Session'
                        : 'Complete & Next Task'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 3: SESSION COMPLETE SUMMARY */}
        {stage === 'finished' && session && (
          <div className="animate-mac-modal bg-white dark:bg-[#080000] rounded-3xl border-2 border-emerald-400 dark:border-[#BC0202] p-8 text-center shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-[#830000]/40 text-emerald-600 dark:text-[#FF0000] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-bold text-[#1B365D] dark:text-white">
              Evaluation Session Recorded
            </h2>
            <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1">
              Thank you, <span className="font-bold">{participantLabel}</span>. All task timings and error logs have been saved to the study.
            </p>

            <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto mt-6">
              <div className="p-4 rounded-2xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/60 dark:border-[#830000]">
                <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-neutral-400">
                  Passed
                </p>
                <p className="text-xl font-extrabold text-emerald-600 mt-1">
                  {passedTasksCount}/{tasks.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/60 dark:border-[#830000]">
                <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-neutral-400">
                  Total Time
                </p>
                <p className="text-xl font-extrabold text-[#1B365D] dark:text-white mt-1">
                  {formatSeconds(totalRecordedSeconds)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F4FAFC] dark:bg-[#0f0000] border border-[#A0E0EF]/60 dark:border-[#830000]">
                <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-neutral-400">
                  Errors
                </p>
                <p className="text-xl font-extrabold text-red-600 dark:text-[#FF0000] mt-1">
                  {totalRecordedErrors}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
              <button
                type="button"
                onClick={() => {
                  setStage('intro');
                  setParticipantAlias('');
                  setSession(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#830000] text-xs font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-[#830000]/25 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Run Another Participant</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/studies')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B365D] dark:bg-[#BC0202] text-white text-xs font-bold cursor-pointer"
              >
                <span>Return to Researcher Dashboard</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}