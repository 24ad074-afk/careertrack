import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiErrorMessage } from '../services/api';
import type { AnalyticsResponse } from '../types';
import { EmptyState, ErrorBanner, PageSkeleton } from '../components/StateBlocks';

const JOB_TYPE_COLORS = ['#2563eb', '#0f172a', '#7c3aed'];
const STATUS_BAR_COLORS: Record<string, string> = {
  Wishlist: 'bg-amber-600',
  Applied: 'bg-slate-900',
  Assessment: 'bg-violet-600',
  Interview: 'bg-blue-600',
  Offer: 'bg-emerald-600',
  Rejected: 'bg-red-600',
};

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ analytics: AnalyticsResponse }>('/analytics/applications');
      setAnalytics(res.data.analytics);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load application analytics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) return <PageSkeleton rows={5} />;
  if (error) return <ErrorBanner message={error} onRetry={fetchAnalytics} />;
  if (!analytics) return null;

  if (analytics.totalApplications === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Smart Application Insights
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Conversion rates and pipeline trends calculated directly from your applications.
          </p>
        </div>
        <EmptyState
          title="No analytics data available yet"
          description="Once you log job or internship applications, CareerTrack will automatically calculate interview conversion rates, offer ratios, and company breakdowns."
          action={
            <Link
              to="/applications/new"
              className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              Add First Application
            </Link>
          }
        />
      </div>
    );
  }

  const nonZeroJobTypes = analytics.jobTypeDistribution.filter((j) => j.count > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
          Smart Application Insights
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Conversion metrics, monthly submission trends, and company performance computed from your saved records.
        </p>
      </div>

      {/* Primary Conversion Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Applications</p>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-slate-950">
            {analytics.totalApplications}
          </p>
          <p className="mt-1 text-xs text-slate-500">All tracked roles</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Interview Conversion Rate</p>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-blue-700">
            {analytics.interviewConversionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-tabular">
            {analytics.applicationsReachedInterview} of {analytics.totalApplications} reached interviews
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Offer Conversion Rate</p>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-emerald-700">
            {analytics.offerConversionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-tabular">
            {analytics.offersCount} offer{analytics.offersCount === 1 ? '' : 's'} received
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Rejection Percentage</p>
          <p className="mt-2 text-3xl font-bold font-mono-tabular text-red-700">
            {analytics.rejectionPercentage}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-tabular">
            {analytics.rejectedCount} closed / rejected
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Monthly Application Trends
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Applications submitted vs. interviews & offers earned by month
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.monthlyTrends}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="applied" name="Submitted" fill="#0f172a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="interviews" name="Interviewed" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="offers" name="Offers" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Job Type Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Breakdown across Internship, Full-time, and Part-time roles
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZeroJobTypes}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {nonZeroJobTypes.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={JOB_TYPE_COLORS[idx % JOB_TYPE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2 border-t border-slate-100 pt-3">
            {analytics.jobTypeDistribution.map((jt, idx) => (
              <div key={jt.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: JOB_TYPE_COLORS[idx % JOB_TYPE_COLORS.length] }}
                  />
                  <span>{jt.name}</span>
                </div>
                <span className="font-mono-tabular text-slate-600">
                  {jt.count} ({jt.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Status Distribution & Company Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
            Application Status Distribution
          </h3>
          <div className="space-y-3.5">
            {analytics.statusDistribution.map((item) => (
              <div key={item.status}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{item.status}</span>
                  <span className="font-mono-tabular text-slate-600">
                    {item.count} · {item.percentage}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      STATUS_BAR_COLORS[item.status] || 'bg-blue-600'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Company-Wise Application Statistics
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Company</th>
                  <th className="py-2.5 px-4 text-right">Applications</th>
                  <th className="py-2.5 px-4 text-right">Interviews</th>
                  <th className="py-2.5 px-4 text-right">Offers</th>
                  <th className="py-2.5 px-4 text-right">Latest Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {analytics.companyStats.map((company) => (
                  <tr key={company.companyName} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {company.companyName}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                      {company.total}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-blue-700">
                      {company.interviews}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-emerald-700">
                      {company.offers}
                    </td>
                    <td className="py-2.5 px-4 text-right text-xs text-slate-600">
                      {company.latestStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
