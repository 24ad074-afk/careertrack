import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowRight, FiBriefcase } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';

const HERO_IMAGE = '/src/assets/images/hero_career_workspace_1797073262398.jpg';

const CAPABILITIES = [
  {
    index: '01',
    title: 'Structured Application Pipeline',
    description:
      'Log roles across Wishlist, Applied, Assessment, Interview, Offer, and Rejected stages with full compensation, work mode, and posting records.',
    span: 'lg:col-span-2',
  },
  {
    index: '02',
    title: 'Multi-Round Interview Tracker',
    description:
      'Keep round schedules, interviewer names, and technical prep notes linked directly to each active application.',
    span: 'lg:col-span-1',
  },
  {
    index: '03',
    title: 'Real Conversion Analytics',
    description:
      'Compute interview conversion rates, offer ratios, and monthly submission velocity strictly from your saved records.',
    span: 'lg:col-span-1',
  },
  {
    index: '04',
    title: 'Follow-Up & Deadline Alerts',
    description:
      'Schedule time-validated reminders for recruiter follow-ups, take-home deadlines, and upcoming interviews.',
    span: 'lg:col-span-2',
  },
];

export default function LandingPage() {
  const { isAuthenticated, loginDemo, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [heroImgError, setHeroImgError] = useState(false);

  const handleLaunchDemo = async () => {
    try {
      await loginDemo();
      showToast('Signed into the interactive demo workspace');
      navigate('/dashboard');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to open demo workspace'), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            CareerTrack
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#insights"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Insights
            </a>
            <Link
              to="/login"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-blue-700 mb-3">
                Job & Internship Command Center
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-950 leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Track every application from wishlist to signed offer.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                CareerTrack replaces scattered spreadsheets with a unified workspace for
                managing job applications, scheduling multi-round interviews, and measuring
                real conversion rates.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Create Free Account</span>
                  <FiArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <span>{isLoading ? 'Preparing Demo...' : 'Explore Live Demo'}</span>
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span>6 Pipeline Stages</span>
                <span aria-hidden="true">·</span>
                <span>Interview Round Notes</span>
                <span aria-hidden="true">·</span>
                <span>Live Conversion Metrics</span>
                <span aria-hidden="true">·</span>
                <span>Resume Storage</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] rounded-xl border border-slate-200 bg-white overflow-hidden">
                {!heroImgError ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Minimalist software engineer workspace with laptop and planning notebook"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[320px] bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-8 flex flex-col justify-between text-white">
                    <FiBriefcase className="w-8 h-8 text-blue-400" />
                    <div>
                      <p className="font-display text-xl font-semibold">
                        Focused Job Search Workspace
                      </p>
                      <p className="mt-2 text-sm text-slate-300">
                        Applications, interviews, reminders, and analytics in one place.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Bento Capabilities */}
        <section id="capabilities" className="border-t border-slate-200 bg-white py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                Built for structured internship and full-time recruiting cycles
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Every view connects directly to your persistent application records so
                nothing slips between recruiter outreach and final rounds.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.index}
                  className={`${cap.span} rounded-xl border border-slate-200 bg-slate-50/70 p-7 flex flex-col justify-between`}
                >
                  <div>
                    <p className="font-mono-tabular text-xs font-medium text-blue-700 mb-3">
                      {cap.index}.
                    </p>
                    <h3 className="font-display text-lg font-semibold text-slate-950">
                      {cap.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-xl">
                      {cap.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Mechanism-to-Outcome Proof Section */}
        <section id="workflow" className="border-t border-slate-200 bg-slate-50 py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  From application log to measurable interview insights
                </h2>
                <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Instead of guessing which role types or companies convert best, CareerTrack
                  computes exact funnel ratios from your real application history.
                </p>
              </div>

              <div id="insights" className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl px-6">
                <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Real-Time Funnel Calculations
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Interview conversion, offer rate, and rejection share computed live from MongoDB records.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                    0% fabricated numbers
                  </span>
                </div>
                <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Scoped Candidate Privacy
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Password hashing, JWT session protection, and strict per-user record ownership.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                    Per-user isolation
                  </span>
                </div>
                <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Resume & Profile Vault
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Keep your latest PDF or DOCX resume ready alongside target roles and account settings.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                    PDF · DOC · DOCX
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-900">CareerTrack</span>
            <span aria-hidden="true">·</span>
            <span>Smart Job & Internship Tracker</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-slate-900 transition-colors">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-slate-900 transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
