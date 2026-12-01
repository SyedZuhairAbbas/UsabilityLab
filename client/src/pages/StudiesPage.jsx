import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  ExternalLink,
  Layers,
  Trash2,
  Edit3,
  FolderKanban,
  X,
  Loader2,
  ArrowUpRight,
  AlertTriangle
} from 'lucide-react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useToast } from '../context/ToastContext';

const STATUS_STYLES = {
  draft:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-neutral-900 dark:text-neutral-300 dark:border-neutral-700',
  active:
    'bg-[#A0E0EF]/40 text-[#005A9C] border-[#60C1E5]/50 dark:bg-[#830000]/40 dark:text-[#FF0000] dark:border-[#BC0202]',
  closed:
    'bg-[#1B365D]/10 text-[#1B365D] border-[#1B365D]/20 dark:bg-[#830000]/20 dark:text-red-300 dark:border-[#830000]'
};

const EMPTY_FORM = {
  title: '',
  targetUrl: '',
  description: '',
  status: 'draft'
};

export default function StudiesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [studies, setStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudy, setEditingStudy] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Animated Delete Confirmation Modal state
  const [studyToDelete, setStudyToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStudies = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await axios.get('/api/studies', { withCredentials: true });
      setStudies(data.studies || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load studies';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudies();
  }, []);

  const openCreateModal = () => {
    setEditingStudy(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (e, study) => {
    e.stopPropagation();
    setEditingStudy(study);
    setForm({
      title: study.title || '',
      targetUrl: study.targetUrl || '',
      description: study.description || '',
      status: study.status || 'draft'
    });
    setModalOpen(true);
  };

  const handleSaveStudy = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingStudy) {
        const { data } = await axios.patch(
          `/api/studies/${editingStudy._id}`,
          form,
          { withCredentials: true }
        );
        setStudies((prev) =>
          prev.map((item) =>
            item._id === editingStudy._id
              ? { ...data.study, taskCount: item.taskCount ?? 0 }
              : item
          )
        );
        toast.success('Study updated successfully');
      } else {
        const { data } = await axios.post('/api/studies', form, {
          withCredentials: true
        });
        setStudies((prev) => [{ ...data.study, taskCount: 0 }, ...prev]);
        toast.success('New study created');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save study');
    } finally {
      setSubmitting(false);
    }
  };

  const requestDeleteStudy = (e, study) => {
    e.stopPropagation();
    setStudyToDelete(study);
  };

  const confirmDeleteStudy = async () => {
    if (!studyToDelete) return;
    setDeleting(true);

    try {
      await axios.delete(`/api/studies/${studyToDelete._id}`, {
        withCredentials: true
      });
      setStudies((prev) => prev.filter((item) => item._id !== studyToDelete._id));
      toast.alert(`Deleted "${studyToDelete.title}"`);
      setStudyToDelete(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete study');
    } finally {
      setDeleting(false);
    }
  };

  const filteredStudies = useMemo(() => {
    return studies.filter((study) => {
      const matchesStatus =
        statusFilter === 'all' || study.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        study.title.toLowerCase().includes(q) ||
        study.targetUrl.toLowerCase().includes(q) ||
        (study.description || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [studies, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = studies.length;
    const active = studies.filter((s) => s.status === 'active').length;
    const drafts = studies.filter((s) => s.status === 'draft').length;
    const tasks = studies.reduce((sum, s) => sum + (s.taskCount || 0), 0);
    return { total, active, drafts, tasks };
  }, [studies]);

  return (
    <div className="min-h-screen bg-[#F4FAFC] dark:bg-[#000000] transition-colors duration-300">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1B365D] dark:text-white">
              Usability Studies
            </h1>
            <p className="text-sm text-slate-600 dark:text-neutral-400 mt-0.5">
              Create evaluation studies, define target interfaces, and build hierarchical task analyses.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#830000] dark:to-[#BC0202] dark:hover:from-[#BC0202] dark:hover:to-[#FF0000] text-white text-sm font-semibold shadow-md shadow-[#005A9C]/20 dark:shadow-[#830000]/40 hover:shadow-lg hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#A0E0EF] dark:text-white" />
            <span>New Study</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/60 dark:border-[#830000] p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Total Studies
            </p>
            <p className="text-2xl font-bold text-[#1B365D] dark:text-white mt-1">
              {stats.total}
            </p>
          </div>
          <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/60 dark:border-[#830000] p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#005A9C] dark:text-[#FF0000]">
              Active Studies
            </p>
            <p className="text-2xl font-bold text-[#005A9C] dark:text-[#FF0000] mt-1">
              {stats.active}
            </p>
          </div>
          <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/60 dark:border-[#830000] p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Drafts
            </p>
            <p className="text-2xl font-bold text-slate-700 dark:text-neutral-200 mt-1">
              {stats.drafts}
            </p>
          </div>
          <div className="bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/60 dark:border-[#830000] p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#005A9C] dark:text-[#FF0000]">
              Planned Tasks
            </p>
            <p className="text-2xl font-bold text-[#1B365D] dark:text-white mt-1">
              {stats.tasks}
            </p>
          </div>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search studies by title, URL, or notes..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30 transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-[#0a0000] p-1 rounded-xl border border-[#A0E0EF]/60 dark:border-[#830000] w-fit">
            {['all', 'draft', 'active', 'closed'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all duration-200 cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-[#1B365D] text-white dark:bg-[#BC0202] dark:text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1B365D] hover:bg-[#F4FAFC] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-[#830000]/30'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content States */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-[#005A9C] dark:text-[#FF0000]">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            <span className="text-sm font-medium">Loading usability studies...</span>
          </div>
        ) : error ? (
          <div className="bg-red-50 dark:bg-[#830000]/30 border border-red-200 dark:border-[#FF0000] text-red-700 dark:text-[#FF0000] rounded-2xl p-6 text-sm">
            {error}
          </div>
        ) : filteredStudies.length === 0 ? (
          <div className="bg-white dark:bg-[#080000] border border-dashed border-[#60C1E5] dark:border-[#BC0202] rounded-2xl p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#A0E0EF]/40 dark:bg-[#830000]/40 text-[#005A9C] dark:text-[#FF0000] flex items-center justify-center mx-auto mb-3">
              <FolderKanban className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#1B365D] dark:text-white">
              {studies.length === 0 ? 'No studies created yet' : 'No matching studies'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-1 max-w-md mx-auto">
              {studies.length === 0
                ? 'Start your first HCI usability study to define user goals, task steps, and evaluation metrics.'
                : 'Try adjusting your search filter or status tab.'}
            </p>
            {studies.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#005A9C] hover:bg-[#1B365D] dark:bg-[#BC0202] dark:hover:bg-[#FF0000] text-white text-sm font-semibold hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Study</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStudies.map((study) => (
              <div
                key={study._id}
                onClick={() => navigate(`/studies/${study._id}`)}
                className="group bg-white dark:bg-[#080000] rounded-2xl border border-[#A0E0EF]/70 dark:border-[#830000] p-5 shadow-xs hover:shadow-lg dark:hover:shadow-[#830000]/35 hover:border-[#60C1E5] dark:hover:border-[#FF0000] hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                        STATUS_STYLES[study.status] || STATUS_STYLES.draft
                      }`}
                    >
                      {study.status}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => openEditModal(e, study)}
                        title="Edit study"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#005A9C] hover:bg-[#F4FAFC] dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => requestDeleteStudy(e, study)}
                        title="Delete study"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h2 className="text-base font-bold text-[#1B365D] group-hover:text-[#005A9C] dark:text-white dark:group-hover:text-[#FF0000] transition-colors line-clamp-1">
                    {study.title}
                  </h2>

                  <a
                    href={study.targetUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#005A9C] dark:text-[#FF0000] hover:underline mt-1 break-all"
                  >
                    <span className="truncate max-w-[240px]">{study.targetUrl}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>

                  {study.description && (
                    <p className="text-xs text-slate-600 dark:text-neutral-400 mt-3 line-clamp-2 leading-relaxed">
                      {study.description}
                    </p>
                  )}
                </div>

                <div className="pt-4 mt-5 border-t border-slate-100 dark:border-[#830000]/50 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#1B365D] dark:text-neutral-200">
                    <Layers className="w-3.5 h-3.5 text-[#005A9C] dark:text-[#FF0000]" />
                    <span>
                      {study.taskCount || 0}{' '}
                      {(study.taskCount || 0) === 1 ? 'Task' : 'Tasks'}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-semibold text-[#005A9C] dark:text-[#FF0000] group-hover:translate-x-1 transition-transform duration-200">
                    <span>Task Builder</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* macOS-Style Create / Edit Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B365D]/40 dark:bg-black/80 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-mac-modal bg-white dark:bg-[#050000] rounded-2xl border border-[#A0E0EF] dark:border-[#BC0202] shadow-2xl w-full max-w-lg p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#830000]/60">
              <h3 className="text-lg font-bold text-[#1B365D] dark:text-white">
                {editingStudy ? 'Edit Usability Study' : 'Create New Study'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-neutral-400 dark:hover:text-[#FF0000] dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudy} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                  Study Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Checkout Flow Usability Evaluation"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                  Target URL or Prototype Link *
                </label>
                <input
                  type="text"
                  required
                  value={form.targetUrl}
                  onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                  placeholder="https://example.com or Figma prototype URL"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30 cursor-pointer"
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                  Description & Research Scope
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Outline participant goals, scope, or evaluation notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/30 dark:focus:ring-[#BC0202]/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#830000]/60">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#830000] text-sm font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-[#830000]/25 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#830000] dark:to-[#BC0202] dark:hover:from-[#BC0202] dark:hover:to-[#FF0000] text-white text-sm font-semibold shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingStudy ? 'Save Changes' : 'Create Study'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Animated "Are You Sure?" Delete Confirmation Modal */}
      {studyToDelete && (
        <div
          onClick={() => !deleting && setStudyToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B365D]/45 dark:bg-black/80 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-mac-modal bg-white dark:bg-[#080000] rounded-2xl border-2 border-red-200 dark:border-[#BC0202] shadow-2xl w-full max-w-md p-6"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-red-100 dark:bg-[#830000]/40 text-red-600 dark:text-[#FF0000] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-[#1B365D] dark:text-white">
                  Are you sure?
                </h3>
                <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1 leading-relaxed">
                  You are about to permanently delete{' '}
                  <span className="font-bold text-[#1B365D] dark:text-[#FF0000]">
                    "{studyToDelete.title}"
                  </span>{' '}
                  and all of its task analysis steps. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100 dark:border-[#830000]/60">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setStudyToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-sm font-semibold text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteStudy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 dark:bg-[#BC0202] dark:hover:bg-[#FF0000] text-white text-sm font-semibold shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Yes, Delete Study</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}