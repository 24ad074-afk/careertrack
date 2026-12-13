import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { FiDownload, FiFileText, FiTrash2, FiUpload } from 'react-icons/fi';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ResumeInfo, User } from '../types';
import { ErrorBanner, PageSkeleton } from '../components/StateBlocks';
import { formatDisplayDate, formatFileSize } from '../utils/formatters';

export default function ProfilePage() {
  const { setUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [location, setLocation] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [uploadingResume, setUploadingResume] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ profile: User }>('/profile');
      const p = res.data.profile;
      setProfile(p);
      setName(p.name);
      setEmail(p.email);
      setTargetRole(p.targetRole || '');
      setLocation(p.location || '');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load profile'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put<{ user: User }>('/profile', {
        name: name.trim(),
        email: email.trim(),
        targetRole: targetRole.trim(),
        location: location.trim(),
      });
      setProfile((prev) => (prev ? { ...prev, ...res.data.user } : res.data.user));
      setUser(res.data.user);
      showToast('Profile details updated');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Resume file must be smaller than 2 MB', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploadingResume(true);
    try {
      const res = await api.post<{ resume: ResumeInfo }>('/profile/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile((prev) => (prev ? { ...prev, resume: res.data.resume } : prev));
      showToast('Resume uploaded successfully');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Resume upload failed'), 'error');
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const handleDownloadResume = async () => {
    if (!profile?.resume) return;
    try {
      const res = await api.get<Blob>('/profile/resume/download', {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = profile.resume.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to download resume'), 'error');
    }
  };

  const handleDeleteResume = async () => {
    try {
      await api.delete('/profile/resume');
      setProfile((prev) => (prev ? { ...prev, resume: null } : prev));
      showToast('Resume removed');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove resume'), 'error');
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/profile/change-password', {
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to change password'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <PageSkeleton rows={4} />;
  if (error) return <ErrorBanner message={error} onRetry={loadProfile} />;
  if (!profile) return null;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
          Profile Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage your candidate profile, uploaded resume, and account security.
        </p>
      </div>

      {/* Account Summary Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-slate-950">{profile.name}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {profile.email} · Member since{' '}
            <span className="font-mono-tabular">{formatDisplayDate(profile.createdAt)}</span>
          </p>
        </div>
        {profile.accountSummary && (
          <div className="flex items-center gap-6 text-xs text-slate-600">
            <div>
              <span className="block text-slate-400">Applications</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-900">
                {profile.accountSummary.totalApplications}
              </span>
            </div>
            <div>
              <span className="block text-slate-400">Interviews</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-900">
                {profile.accountSummary.totalInterviews}
              </span>
            </div>
            <div>
              <span className="block text-slate-400">Reminders</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-900">
                {profile.accountSummary.totalReminders}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Personal Information */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <h3 className="font-display text-base font-semibold text-slate-900">
          Personal Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email address
            </label>
            <input
              id="prof-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="prof-role" className="block text-sm font-medium text-slate-700 mb-1">
              Target role
            </label>
            <input
              id="prof-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Software Engineer Intern"
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="prof-loc" className="block text-sm font-medium text-slate-700 mb-1">
              Preferred location
            </label>
            <input
              id="prof-loc"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., San Francisco, CA or Remote"
              className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Resume Management */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Resume Management
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Accepted formats: PDF, DOC, DOCX, or TXT up to 2 MB.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap self-start">
            <FiUpload className="w-4 h-4" />
            <span>{uploadingResume ? 'Uploading...' : 'Upload Resume'}</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleResumeUpload}
              disabled={uploadingResume}
              className="sr-only"
            />
          </label>
        </div>

        {profile.resume ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FiFileText className="w-5 h-5 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {profile.resume.fileName}
                </p>
                <p className="text-xs text-slate-500 font-mono-tabular">
                  {formatFileSize(profile.resume.size)} · Uploaded{' '}
                  {formatDisplayDate(profile.resume.uploadedAt)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadResume}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FiDownload className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteResume}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-red-200 bg-white text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <FiTrash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No resume uploaded yet.</p>
        )}
      </section>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <h3 className="font-display text-base font-semibold text-slate-900">
          Change Password
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pw-curr" className="block text-xs font-medium text-slate-700 mb-1">
              Current password
            </label>
            <input
              id="pw-curr"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="block text-xs font-medium text-slate-700 mb-1">
              New password
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="pw-conf" className="block text-xs font-medium text-slate-700 mb-1">
              Confirm new password
            </label>
            <input
              id="pw-conf"
              type="password"
              required
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingPassword}
            className="px-4 py-2 rounded-md border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
