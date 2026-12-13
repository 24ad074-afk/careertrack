import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiPlus } from 'react-icons/fi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiErrorMessage } from '../services/api';
import type { DashboardResponse } from '../types';
import { EmptyState, ErrorBanner, PageSkeleton } from '../components/StateBlocks';
import {
  formatDisplayDate,
  formatTime12h,
  getStatusTextColor,
} from '../utils/formatters';

const STATUS_COLORS: Record<string, string> = {
  Wishlist: '#d97706',
  Applied: '#0f172a',
  Assessment: '#7c3aed',
  Interview: '#2563eb',
  Offer: '#16a34a',
  Rejected: '#dc2626',
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<DashboardResponse>('/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  if (loading) return <PageSkeleton rows={5} />;
  if (error) return <ErrorBanner message={error} onRetry={fetchDashboard} />;
  if (!data) return null;

  const { stats, statusDistribution, monthlyActivity, recentApplications, upcomingInterviews } =
    data;

  const kpis = [
    { label: 'Total Applications', value: stats.totalApplications, tone: 'text-slate-950' },
    { label: 'Applied Jobs', value: stats.appliedCount, tone: 'text-slate-900' },
    { label: 'Interviews Scheduled', value: stats.interviewsScheduledCount, tone: 'text-blue-700' },
    { label: 'Offers Received', value: stats.offersCount, tone: 'text-emerald-700' },
    { label: 'Rejected', value: stats.rejectedCount, tone: 'text-red-700' },
    { label: 'Pending Review', value: stats.pendingCount, tone: 'text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Pipeline Overview
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Live metrics calculated from your saved applications and interview schedules.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/analytics"
            className="px-4 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            View Insights
          </Link>
          <Link
            to="/applications/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <FiPlus className="w-4 h-4 shrink-0" />
            <span>New Application</span>
          </Link>
        </div>
      </div>

      {/* 6 KPI Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-slate-200 bg-white px-4 py-4"
          >
            <p className="text-xs font-medium text-slate-500 truncate">{item.label}</p>
            <p className={`mt-2 text-2xl font-bold font-mono-tabular ${item.tone}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {stats.totalApplications === 0 ? (
        <EmptyState
          title="No job applications recorded yet"
          description="Add your first internship or full-time application to populate real-time pipeline charts, interview schedules, and conversion insights."
          action={
            <Link
              to="/applications/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              <FiPlus className="w-4 h-4" />
              <span>Add First Application</span>
            </Link>
          }
        />
      ) : (
        <>
          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="mb-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Application Status Distribution
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Current count across each recruiting stage
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusDistribution} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="status"
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Applications" radius={[4, 4, 0, 0]} maxBarSize={42}>
                      {statusDistribution.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#2563eb'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="mb-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Monthly Application Activity
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submissions grouped by application month
                </p>
              </div>
              <div className="h-64 w-full">
                {monthlyActivity.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    No dated application activity yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyActivity} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12, fill: '#475569' }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#475569' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f1f5f9' }}
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="applications"
                        name="Applications"
                        fill="#2563eb"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>
          </div>

          {/* Recent Applications & Upcoming Interviews */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Recent Applications
                </h3>
                <Link
                  to="/applications"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                >
                  <span>View all</span>
                  <FiArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {recentApplications.map((app) => (
                  <div
                    key={app._id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/applications/${app._id}/edit`}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-600 truncate block"
                      >
                        {app.companyName} — {app.jobRole}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {app.jobType} · {app.workMode} · {app.location} ·{' '}
                        <span className="font-mono-tabular">
                          {formatDisplayDate(app.applicationDate)}
                        </span>
                      </p>
                    </div>
                    <span className={`text-xs whitespace-nowrap shrink-0 ${getStatusTextColor(app.status)}`}>
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Upcoming Interviews
                </h3>
                <Link
                  to="/interviews"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                >
                  <span>Manage</span>
                  <FiArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {upcomingInterviews.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm text-slate-600">No upcoming interviews scheduled.</p>
                  <Link
                    to="/interviews"
                    className="mt-3 inline-block text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Schedule an interview
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingInterviews.map((iv) => (
                    <div key={iv._id} className="px-5 py-3.5 hover:bg-slate-50/80 transition-colors">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {iv.companyName} — {iv.interviewRound}
                        </p>
                        <span className="text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
                          {iv.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {iv.jobRole}
                        {iv.interviewerName ? ` · With ${iv.interviewerName}` : ''}
                      </p>
                      <p className="mt-1 text-xs font-mono-tabular text-slate-700">
                        {formatDisplayDate(iv.interviewDate)} · {formatTime12h(iv.interviewTime)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
