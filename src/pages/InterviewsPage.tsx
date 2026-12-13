import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FiEdit2, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Application, Interview, InterviewStatus } from '../types';
import { EmptyState, ErrorBanner, PageSkeleton } from '../components/StateBlocks';
import {
  INTERVIEW_STATUS_OPTIONS,
  formatDisplayDate,
  formatTime12h,
  getInterviewStatusTextColor,
} from '../utils/formatters';

export default function InterviewsPage() {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'all' | 'upcoming' | 'past'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [applicationId, setApplicationId] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewTime, setInterviewTime] = useState('10:00');
  const [interviewRound, setInterviewRound] = useState('');
  const [interviewerName, setInterviewerName] = useState('');
  const [preparationNotes, setPreparationNotes] = useState('');
  const [status, setStatus] = useState<InterviewStatus>('Scheduled');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ivRes, appRes] = await Promise.all([
        api.get<{ interviews: Interview[] }>('/interviews'),
        api.get<{ applications: Application[] }>('/applications'),
      ]);
      setInterviews(ivRes.data.interviews);
      setApplications(appRes.data.applications);
      if (appRes.data.applications.length > 0 && !applicationId) {
        setApplicationId(appRes.data.applications[0]._id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load interviews'));
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setApplicationId(applications[0]?._id || '');
    setInterviewDate(new Date().toISOString().split('T')[0]);
    setInterviewTime('10:00');
    setInterviewRound('');
    setInterviewerName('');
    setPreparationNotes('');
    setStatus('Scheduled');
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (iv: Interview) => {
    setEditingId(iv._id);
    setApplicationId(iv.applicationId);
    setInterviewDate(iv.interviewDate);
    setInterviewTime(iv.interviewTime);
    setInterviewRound(iv.interviewRound);
    setInterviewerName(iv.interviewerName || '');
    setPreparationNotes(iv.preparationNotes || '');
    setStatus(iv.status);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!applicationId || !interviewDate || !interviewTime || !interviewRound.trim()) {
      showToast('Please complete all required interview fields', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        applicationId,
        interviewDate,
        interviewTime,
        interviewRound: interviewRound.trim(),
        interviewerName: interviewerName.trim(),
        preparationNotes: preparationNotes.trim(),
        status,
      };
      if (editingId) {
        const res = await api.put<{ interview: Interview }>(`/interviews/${editingId}`, payload);
        setInterviews((prev) =>
          prev.map((item) => (item._id === editingId ? res.data.interview : item))
        );
        showToast('Interview updated');
      } else {
        const res = await api.post<{ interview: Interview }>('/interviews', payload);
        setInterviews((prev) => [...prev, res.data.interview]);
        showToast('Interview scheduled');
      }
      setFormOpen(false);
      resetForm();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save interview'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: InterviewStatus) => {
    try {
      const res = await api.put<{ interview: Interview }>(`/interviews/${id}`, {
        status: nextStatus,
      });
      setInterviews((prev) => prev.map((iv) => (iv._id === id ? res.data.interview : iv)));
      showToast(`Interview marked as ${nextStatus}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/interviews/${id}`);
      setInterviews((prev) => prev.filter((iv) => iv._id !== id));
      showToast('Interview deleted');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete interview'), 'error');
    }
  };

  const todayIso = new Date().toISOString().split('T')[0];
  const filteredInterviews = interviews.filter((iv) => {
    if (tab === 'upcoming') {
      return (
        (iv.status === 'Scheduled' || iv.status === 'Rescheduled') &&
        iv.interviewDate >= todayIso
      );
    }
    if (tab === 'past') {
      return iv.status === 'Completed' || iv.status === 'Cancelled' || iv.interviewDate < todayIso;
    }
    return true;
  });

  if (loading) return <PageSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Interview Tracker
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Schedule rounds, capture interviewer details, and keep technical prep notes organized.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          disabled={applications.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <FiPlus className="w-4 h-4 shrink-0" />
          <span>Schedule Interview</span>
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {applications.length === 0 ? (
        <EmptyState
          title="Add an application before scheduling interviews"
          description="Interviews link directly to a saved job or internship application in your pipeline."
          action={
            <Link
              to="/applications/new"
              className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              Add Application
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {[
              { id: 'all', label: 'All Interviews' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Completed & Past' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'all' | 'upcoming' | 'past')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredInterviews.length === 0 ? (
            <EmptyState
              title="No interviews in this view"
              description="Schedule an upcoming technical screen, coding round, or behavioral interview."
              action={
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
                >
                  Schedule Interview
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInterviews.map((iv) => (
                <div
                  key={iv._id}
                  className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-950">
                          {iv.companyName} — {iv.interviewRound}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {iv.jobRole}
                          {iv.interviewerName ? ` · Interviewer: ${iv.interviewerName}` : ''}
                        </p>
                      </div>
                      <select
                        value={iv.status}
                        aria-label={`Interview status for ${iv.companyName}`}
                        onChange={(e) =>
                          void handleStatusChange(iv._id, e.target.value as InterviewStatus)
                        }
                        className={`text-xs border border-slate-200 rounded px-2 py-1 bg-white ${getInterviewStatusTextColor(
                          iv.status
                        )}`}
                      >
                        {INTERVIEW_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="text-slate-900 font-normal">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <p className="text-xs font-mono-tabular text-slate-700 pt-1">
                      {formatDisplayDate(iv.interviewDate)} · {formatTime12h(iv.interviewTime)}
                    </p>

                    {iv.preparationNotes && (
                      <p className="text-sm text-slate-600 pt-2 border-t border-slate-100 whitespace-pre-wrap leading-relaxed">
                        {iv.preparationNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditForm(iv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(iv._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal Form */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-950">
                {editingId ? 'Edit Interview' : 'Schedule Interview'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="iv-app" className="block text-sm font-medium text-slate-700 mb-1">
                  Application <span className="text-red-600">*</span>
                </label>
                <select
                  id="iv-app"
                  required
                  value={applicationId}
                  onChange={(e) => setApplicationId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {applications.map((app) => (
                    <option key={app._id} value={app._id}>
                      {app.companyName} — {app.jobRole}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="iv-date" className="block text-sm font-medium text-slate-700 mb-1">
                    Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="iv-date"
                    type="date"
                    required
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="iv-time" className="block text-sm font-medium text-slate-700 mb-1">
                    Time <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="iv-time"
                    type="time"
                    required
                    value={interviewTime}
                    onChange={(e) => setInterviewTime(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="iv-round" className="block text-sm font-medium text-slate-700 mb-1">
                    Interview round <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="iv-round"
                    type="text"
                    required
                    value={interviewRound}
                    onChange={(e) => setInterviewRound(e.target.value)}
                    placeholder="e.g., Technical Screen"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="iv-status" className="block text-sm font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    id="iv-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as InterviewStatus)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {INTERVIEW_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="iv-interviewer" className="block text-sm font-medium text-slate-700 mb-1">
                  Interviewer name & role
                </label>
                <input
                  id="iv-interviewer"
                  type="text"
                  value={interviewerName}
                  onChange={(e) => setInterviewerName(e.target.value)}
                  placeholder="e.g., Alex Morgan (Senior Engineer)"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="iv-notes" className="block text-sm font-medium text-slate-700 mb-1">
                  Preparation notes
                </label>
                <textarea
                  id="iv-notes"
                  rows={3}
                  value={preparationNotes}
                  onChange={(e) => setPreparationNotes(e.target.value)}
                  placeholder="Topics to review, questions to ask the interviewer..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Interview' : 'Schedule Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
