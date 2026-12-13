import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FiCheck, FiPlus, FiTrash2 } from 'react-icons/fi';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Reminder, ReminderType } from '../types';
import { EmptyState, ErrorBanner, PageSkeleton } from '../components/StateBlocks';
import { REMINDER_TYPE_OPTIONS, formatDisplayDateTime } from '../utils/formatters';

const getDefaultReminderInput = () => {
  const dt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T10:00`;
};

export default function RemindersPage() {
  const { showToast } = useToast();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'overdue' | 'completed'>('all');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderDate, setReminderDate] = useState(getDefaultReminderInput());
  const [reminderType, setReminderType] = useState<ReminderType>('Follow-up');
  const [submitting, setSubmitting] = useState(false);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ reminders: Reminder[] }>('/reminders');
      setReminders(res.data.reminders);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load reminders'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReminders();
  }, [loadReminders]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please enter a reminder title', 'error');
      return;
    }
    const parsed = new Date(reminderDate);
    if (!reminderDate || Number.isNaN(parsed.getTime())) {
      showToast('Please select a valid date and time', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ reminder: Reminder }>('/reminders', {
        title: title.trim(),
        description: description.trim(),
        reminderDate,
        reminderType,
      });
      setReminders((prev) =>
        [...prev, res.data.reminder].sort(
          (a, b) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime()
        )
      );
      setTitle('');
      setDescription('');
      setReminderDate(getDefaultReminderInput());
      showToast('Reminder scheduled');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create reminder'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleComplete = async (rem: Reminder) => {
    try {
      const res = await api.put<{ reminder: Reminder }>(`/reminders/${rem._id}`, {
        isCompleted: !rem.isCompleted,
      });
      setReminders((prev) =>
        prev.map((item) => (item._id === rem._id ? res.data.reminder : item))
      );
      showToast(rem.isCompleted ? 'Reminder marked active' : 'Reminder completed');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update reminder'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/reminders/${id}`);
      setReminders((prev) => prev.filter((item) => item._id !== id));
      showToast('Reminder deleted');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete reminder'), 'error');
    }
  };

  const nowMs = Date.now();
  const filtered = reminders.filter((r) => {
    const dueMs = new Date(r.reminderDate).getTime();
    if (filter === 'upcoming') return !r.isCompleted && dueMs >= nowMs;
    if (filter === 'overdue') return !r.isCompleted && dueMs < nowMs;
    if (filter === 'completed') return r.isCompleted;
    return true;
  });

  if (loading) return <PageSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
          Reminders & Notifications
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Stay ahead of interview prep, recruiter follow-ups, and application deadlines.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadReminders} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Reminder Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-900">
            New Reminder
          </h3>

          <div>
            <label htmlFor="rem-title" className="block text-xs font-medium text-slate-700 mb-1">
              Title <span className="text-red-600">*</span>
            </label>
            <input
              id="rem-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Follow up with Stripe recruiter"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="rem-type" className="block text-xs font-medium text-slate-700 mb-1">
              Reminder type
            </label>
            <select
              id="rem-type"
              value={reminderType}
              onChange={(e) => setReminderType(e.target.value as ReminderType)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {REMINDER_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rem-date" className="block text-xs font-medium text-slate-700 mb-1">
              Date & time <span className="text-red-600">*</span>
            </label>
            <input
              id="rem-date"
              type="datetime-local"
              required
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="rem-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              id="rem-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional checklist or email draft notes..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            <FiPlus className="w-4 h-4" />
            <span>{submitting ? 'Saving...' : 'Add Reminder'}</span>
          </button>
        </form>

        {/* Reminders List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {[
              { id: 'all', label: 'All' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'completed', label: 'Completed' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setFilter(item.id as 'all' | 'upcoming' | 'overdue' | 'completed')
                }
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filter === item.id
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No reminders in this filter"
              description="Create a reminder on the left for upcoming interviews, recruiter follow-ups, or offer deadlines."
            />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {filtered.map((rem) => {
                const isOverdue = !rem.isCompleted && new Date(rem.reminderDate).getTime() < nowMs;
                return (
                  <div
                    key={rem._id}
                    className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleComplete(rem)}
                        aria-label={rem.isCompleted ? 'Mark incomplete' : 'Mark complete'}
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          rem.isCompleted
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white hover:border-blue-600'
                        }`}
                      >
                        {rem.isCompleted && <FiCheck className="w-3.5 h-3.5" />}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            rem.isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {rem.title}
                        </p>
                        {rem.description && (
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {rem.description}
                          </p>
                        )}
                        <p className="mt-1.5 text-xs text-slate-500">
                          <span>{rem.reminderType}</span>
                          <span aria-hidden="true"> · </span>
                          <span
                            className={`font-mono-tabular ${
                              isOverdue ? 'text-red-700 font-medium' : ''
                            }`}
                          >
                            {formatDisplayDateTime(rem.reminderDate)}
                            {isOverdue ? ' (Overdue)' : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDelete(rem._id)}
                      aria-label={`Delete reminder ${rem.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded shrink-0"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
