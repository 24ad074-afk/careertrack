import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Application, ApplicationStatus, JobType, WorkMode } from '../types';
import {
  APPLICATION_STATUS_OPTIONS,
  JOB_TYPE_OPTIONS,
  WORK_MODE_OPTIONS,
} from '../utils/formatters';
import { ErrorBanner, PageSkeleton } from '../components/StateBlocks';

const getTodayIso = () => new Date().toISOString().split('T')[0];

export default function ApplicationFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [jobType, setJobType] = useState<JobType>('Internship');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Remote');
  const [applicationDate, setApplicationDate] = useState(getTodayIso());
  const [jobUrl, setJobUrl] = useState('');
  const [salary, setSalary] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [jobDescription, setJobDescription] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    api
      .get<{ application: Application }>(`/applications/${id}`)
      .then((res) => {
        if (!active) return;
        const app = res.data.application;
        setCompanyName(app.companyName);
        setJobRole(app.jobRole);
        setJobType(app.jobType);
        setLocation(app.location);
        setWorkMode(app.workMode);
        setApplicationDate(app.applicationDate);
        setJobUrl(app.jobUrl || '');
        setSalary(app.salary || '');
        setStatus(app.status);
        setJobDescription(app.jobDescription || '');
        setNotes(app.notes || '');
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load application'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!companyName.trim() || !jobRole.trim()) {
      setError('Company name and job role are required.');
      return;
    }

    if (jobUrl.trim()) {
      try {
        const parsed = new URL(jobUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('Job posting URL must start with http:// or https://');
          return;
        }
      } catch {
        setError('Please enter a valid URL (e.g., https://company.com/jobs/123).');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        companyName: companyName.trim(),
        jobRole: jobRole.trim(),
        jobType,
        location: location.trim() || 'Remote',
        workMode,
        applicationDate,
        jobUrl: jobUrl.trim(),
        salary: salary.trim(),
        status,
        jobDescription: jobDescription.trim(),
        notes: notes.trim(),
      };

      if (isEditMode && id) {
        await api.put(`/applications/${id}`, payload);
        showToast('Application updated successfully');
      } else {
        await api.post('/applications', payload);
        showToast('Application added to your tracker');
      }
      navigate('/applications');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save application'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageSkeleton rows={4} />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
          >
            <FiArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Applications</span>
          </Link>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            {isEditMode ? 'Edit Application' : 'Add New Application'}
          </h2>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="app-company" className="block text-sm font-medium text-slate-700 mb-1.5">
              Company name <span className="text-red-600">*</span>
            </label>
            <input
              id="app-company"
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., Stripe"
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="app-role" className="block text-sm font-medium text-slate-700 mb-1.5">
              Job role <span className="text-red-600">*</span>
            </label>
            <input
              id="app-role"
              type="text"
              required
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              placeholder="e.g., Software Engineer Intern"
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="app-type" className="block text-sm font-medium text-slate-700 mb-1.5">
              Job type
            </label>
            <select
              id="app-type"
              value={jobType}
              onChange={(e) => setJobType(e.target.value as JobType)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {JOB_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-mode" className="block text-sm font-medium text-slate-700 mb-1.5">
              Work mode
            </label>
            <select
              id="app-mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as WorkMode)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {WORK_MODE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-location" className="block text-sm font-medium text-slate-700 mb-1.5">
              Location
            </label>
            <input
              id="app-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., San Francisco, CA"
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="app-date" className="block text-sm font-medium text-slate-700 mb-1.5">
              Application date <span className="text-red-600">*</span>
            </label>
            <input
              id="app-date"
              type="date"
              required
              value={applicationDate}
              onChange={(e) => setApplicationDate(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="app-status" className="block text-sm font-medium text-slate-700 mb-1.5">
              Application status
            </label>
            <select
              id="app-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {APPLICATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-salary" className="block text-sm font-medium text-slate-700 mb-1.5">
              Salary or stipend
            </label>
            <input
              id="app-salary"
              type="text"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              placeholder="e.g., $55/hr or $135,000/yr"
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div>
          <label htmlFor="app-url" className="block text-sm font-medium text-slate-700 mb-1.5">
            Job posting URL
          </label>
          <input
            id="app-url"
            type="url"
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            placeholder="https://company.com/careers/role"
            className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label htmlFor="app-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
            Job description
          </label>
          <textarea
            id="app-desc"
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Key responsibilities, tech stack, or requirements..."
            className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label htmlFor="app-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
            Notes
          </label>
          <textarea
            id="app-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Referrals, recruiter contacts, assessment feedback..."
            className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Link
            to="/applications"
            className="px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : isEditMode
              ? 'Save Changes'
              : 'Save Application'}
          </button>
        </div>
      </form>
    </div>
  );
}
