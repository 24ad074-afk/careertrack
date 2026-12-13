import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEdit2, FiExternalLink, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Application, ApplicationStatus } from '../types';
import { EmptyState, ErrorBanner, PageSkeleton } from '../components/StateBlocks';
import {
  APPLICATION_STATUS_OPTIONS,
  JOB_TYPE_OPTIONS,
  formatDisplayDate,
  getStatusTextColor,
  isSafeExternalUrl,
} from '../utils/formatters';

export default function ApplicationsPage() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [jobTypeFilter, setJobTypeFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ applications: Application[] }>('/applications', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          jobType: jobTypeFilter !== 'All' ? jobTypeFilter : undefined,
          sort: sortBy,
        },
      });
      setApplications(res.data.applications);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load applications'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, jobTypeFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadApplications();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadApplications]);

  const handleStatusChange = async (id: string, nextStatus: ApplicationStatus) => {
    try {
      const res = await api.put<{ application: Application }>(`/applications/${id}`, {
        status: nextStatus,
      });
      setApplications((prev) =>
        prev.map((a) => (a._id === id ? res.data.application : a))
      );
      if (selectedApp?._id === id) {
        setSelectedApp(res.data.application);
      }
      showToast(`Status updated to ${nextStatus}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/applications/${id}`);
      setApplications((prev) => prev.filter((a) => a._id !== id));
      setConfirmDeleteId(null);
      if (selectedApp?._id === id) setSelectedApp(null);
      showToast('Application deleted');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete application'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            My Applications
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, update stage statuses, and inspect saved job notes.
          </p>
        </div>
        <Link
          to="/applications/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <FiPlus className="w-4 h-4 shrink-0" />
          <span>Add Application</span>
        </Link>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company, role, or location..."
              aria-label="Search applications"
              className="w-full rounded-md border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <select
            value={jobTypeFilter}
            onChange={(e) => setJobTypeFilter(e.target.value)}
            aria-label="Filter by job type"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="All">All Job Types</option>
            {JOB_TYPE_OPTIONS.map((jt) => (
              <option key={jt} value={jt}>
                {jt}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort applications"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="company">Company (A–Z)</option>
          </select>
        </div>

        {/* Interactive Segmented Status Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {['All', ...APPLICATION_STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadApplications} />}

      {loading ? (
        <PageSkeleton rows={6} />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No matching applications found"
          description={
            search || statusFilter !== 'All' || jobTypeFilter !== 'All'
              ? 'Try clearing your search query or switching status filters.'
              : 'Add your first job or internship application to start tracking progress.'
          }
          action={
            search || statusFilter !== 'All' || jobTypeFilter !== 'All' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('All');
                  setJobTypeFilter('All');
                }}
                className="px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/applications/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
              >
                <FiPlus className="w-4 h-4" />
                <span>Add Application</span>
              </Link>
            )
          }
        />
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Company & Role</th>
                  <th className="py-3 px-4">Type & Mode</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Applied Date</th>
                  <th className="py-3 px-4">Compensation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="text-left group"
                      >
                        <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {app.companyName}
                        </p>
                        <p className="text-xs text-slate-600">{app.jobRole}</p>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {app.jobType} · {app.workMode}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{app.location || '—'}</td>
                    <td className="py-3 px-4 text-xs font-mono-tabular text-slate-600 whitespace-nowrap">
                      {formatDisplayDate(app.applicationDate)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-tabular text-slate-700 whitespace-nowrap">
                      {app.salary || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={app.status}
                        aria-label={`Change status for ${app.companyName}`}
                        onChange={(e) =>
                          void handleStatusChange(app._id, e.target.value as ApplicationStatus)
                        }
                        className={`text-xs bg-transparent border border-slate-200 rounded px-2 py-1 focus:outline-none focus:border-blue-600 ${getStatusTextColor(
                          app.status
                        )}`}
                      >
                        {APPLICATION_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st} className="text-slate-900 font-normal">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {isSafeExternalUrl(app.jobUrl) && (
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open job posting for ${app.companyName}`}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded transition-colors"
                          >
                            <FiExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <Link
                          to={`/applications/${app._id}/edit`}
                          aria-label={`Edit ${app.companyName}`}
                          className="p-1.5 text-slate-400 hover:text-slate-900 rounded transition-colors"
                        >
                          <FiEdit2 className="w-4 h-4" />
                        </Link>
                        {confirmDeleteId === app._id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(app._id)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-slate-200 text-xs text-slate-600 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(app._id)}
                            aria-label={`Delete ${app.companyName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <div className="md:hidden divide-y divide-slate-100">
            {applications.map((app) => (
              <div key={app._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="text-left"
                    >
                      <p className="text-sm font-semibold text-slate-900">{app.companyName}</p>
                      <p className="text-xs text-slate-600">{app.jobRole}</p>
                    </button>
                  </div>
                  <span className={`text-xs ${getStatusTextColor(app.status)}`}>{app.status}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {app.jobType} · {app.workMode} · {app.location || 'Remote'} ·{' '}
                  <span className="font-mono-tabular">
                    {formatDisplayDate(app.applicationDate)}
                  </span>
                </p>
                <div className="flex items-center justify-between pt-1">
                  <select
                    value={app.status}
                    aria-label={`Change status for ${app.companyName}`}
                    onChange={(e) =>
                      void handleStatusChange(app._id, e.target.value as ApplicationStatus)
                    }
                    className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                  >
                    {APPLICATION_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/applications/${app._id}/edit`}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleDelete(app._id)}
                      className="px-2.5 py-1 text-xs font-medium text-red-700 border border-red-200 rounded"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-950">
                  {selectedApp.companyName}
                </h3>
                <p className="text-sm text-slate-600">{selectedApp.jobRole}</p>
              </div>
              <span className={`text-xs ${getStatusTextColor(selectedApp.status)}`}>
                {selectedApp.status}
              </span>
            </div>

            <div className="text-xs text-slate-600 space-y-1 border-y border-slate-100 py-3">
              <p>
                {selectedApp.jobType} · {selectedApp.workMode} · {selectedApp.location || 'Remote'}
              </p>
              <p className="font-mono-tabular">
                Applied {formatDisplayDate(selectedApp.applicationDate)}
                {selectedApp.salary ? ` · ${selectedApp.salary}` : ''}
              </p>
            </div>

            {selectedApp.jobDescription && (
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1">Job Description</p>
                <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
                  {selectedApp.jobDescription}
                </p>
              </div>
            )}

            {selectedApp.notes && (
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1">Personal Notes</p>
                <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
                  {selectedApp.notes}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              {isSafeExternalUrl(selectedApp.jobUrl) && (
                <a
                  href={selectedApp.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span>Open Posting</span>
                  <FiExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link
                to={`/applications/${selectedApp._id}/edit`}
                className="px-4 py-2 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
              >
                Edit Application
              </Link>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-3.5 py-2 rounded-md border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
