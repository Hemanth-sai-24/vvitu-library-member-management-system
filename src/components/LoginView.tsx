import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  BookUser,
  GraduationCap,
  AlertCircle,
} from 'lucide-react';
import { Role } from '../types';

interface LoginViewProps {
  onLogin: (username: string, password: string, role: Role) => Promise<string | null>;
  apiBaseUrl: string;
}

const DEMO_ACCOUNTS: Array<{
  label: string;
  role: Role;
  username: string;
  password: string;
  subtitle: string;
}> = [
  {
    label: 'Librarian Desk',
    role: 'Librarian',
    username: 'librarian',
    password: 'password123',
    subtitle: 'Register members, renew memberships, record fines',
  },
  {
    label: 'Administrator',
    role: 'Administrator',
    username: 'admin',
    password: 'password123',
    subtitle: 'Manage user accounts and monitor system activity',
  },
  {
    label: 'Student Member',
    role: 'Member',
    username: '2025DADBT10169',
    password: 'password123',
    subtitle: 'Hemanth Sai · CSE (Data Science)',
  },
  {
    label: 'Faculty Member',
    role: 'Member',
    username: 'VVITU-FAC-001',
    password: 'password123',
    subtitle: 'Mr. B. Avinash · CSE Department',
  },
];

const VVITU_LOGO_PATH = '/assets/aistudio/VVITU_logo_cropped_12ec5b66.png';

export function LoginView({ onLogin, apiBaseUrl }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<Role>('Librarian');
  const [username, setUsername] = useState('librarian');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleRoleSwitch = (role: Role) => {
    setSelectedRole(role);
    setError(null);
    if (role === 'Administrator') {
      setUsername('admin');
      setPassword('password123');
    } else if (role === 'Librarian') {
      setUsername('librarian');
      setPassword('password123');
    } else {
      setUsername('2025DADBT10169');
      setPassword('password123');
    }
  };

  const handleQuickFill = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setSelectedRole(account.role);
    setUsername(account.username);
    setPassword(account.password);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const errMsg = await onLogin(username, password, selectedRole);
      if (errMsg) {
        setError(errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col lg:flex-row">
      {/* Left Institutional Brand Panel */}
      <aside className="lg:w-[46%] xl:w-[44%] bg-[#0F1E3D] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-14 relative overflow-hidden">
        {/* Subtle Architectural Grid Pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#D85222]/20 blur-3xl"
        />

        <div className="relative z-10">
          {/* VVITU Official Logo Plate */}
          <div className="inline-flex items-center gap-4 bg-white rounded-lg px-4 py-3 shadow-sm">
            {!logoError ? (
              <img
                src={VVITU_LOGO_PATH}
                alt="Vasireddy Venkatadri International Technological University Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-14 w-auto object-contain"
              />
            ) : (
              <div className="h-14 px-4 flex items-center justify-center bg-[#D85222] text-white font-display font-bold text-xl rounded">
                VVITU
              </div>
            )}
            <div className="border-l border-slate-200 pl-4 pr-1">
              <p className="text-xs font-semibold text-[#D85222] tracking-wide">
                Central Library Portal
              </p>
              <p className="text-sm font-bold text-[#0F1E3D] leading-tight mt-0.5">
                Member Management
              </p>
            </div>
          </div>

          <div className="mt-10 lg:mt-14 max-w-lg">
            <p className="text-sm font-medium text-[#F27A4B]">
              Vasireddy Venkatadri International Technological University
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15]">
              Library Member Management System
            </h1>
            <p className="mt-4 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              Centralized member registration, membership validity tracking, renewal processing,
              fine payment records, and institutional access control for VVITU students, faculty,
              and library staff.
            </p>
          </div>

          {/* Stakeholder Capabilities */}
          <div className="mt-10 pt-8 border-t border-white/10 space-y-5 max-w-lg">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#162A52] border border-white/10 flex items-center justify-center shrink-0">
                <BookUser className="w-4 h-4 text-[#F27A4B]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Librarian Operations</h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Register new members, update or delete records, issue and renew memberships, and
                  track fine payments.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#162A52] border border-white/10 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4 text-[#F27A4B]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Student &amp; Faculty Portal</h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  View personal member profile, verify active or expired membership validity, and
                  review fine details.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#162A52] border border-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#F27A4B]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Administrator Oversight</h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Manage system user accounts, monitor overall library activity logs, and export
                  database backups.
                </p>
              </div>
            </div>
          </div>
        </div>

        <footer className="relative z-10 mt-10 pt-6 border-t border-white/10 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>Nambur (V), Pedakakani (M), Guntur - 522 508</span>
          <span>www.vvitu.ac.in · Tel: 0863-2118036</span>
        </footer>
      </aside>

      {/* Right Login Form Panel */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md">
          <div className="bg-white border border-slate-200 rounded-xl p-7 sm:p-8 shadow-xs">
            <div>
              <h2 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
                Sign in to your account
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">
                Select your role and enter your VVITU library credentials.
              </p>
            </div>

            {/* Role Selector Segmented Control */}
            <div className="mt-6">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Select Portal Role
              </label>
              <div
                role="tablist"
                aria-label="User role selection"
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
              >
                {(['Librarian', 'Administrator', 'Member'] as Role[]).map((role) => {
                  const active = selectedRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleRoleSwitch(role)}
                      className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0F1E3D] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#0F1E3D]'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3.5 py-3 text-xs leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {selectedRole === 'Member' ? 'Member ID or Email' : 'Username or Email'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={
                      selectedRole === 'Member'
                        ? 'e.g. 2025DADBT10169'
                        : selectedRole === 'Administrator'
                        ? 'e.g. admin'
                        : 'e.g. librarian'
                    }
                    autoComplete="username"
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] placeholder:text-slate-400 focus:border-[#D85222] focus:ring-2 focus:ring-[#D85222]/15 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] placeholder:text-slate-400 focus:border-[#D85222] focus:ring-2 focus:ring-[#D85222]/15 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 bg-[#D85222] hover:bg-[#BF4418] disabled:opacity-60 text-white font-semibold text-sm py-2.5 px-5 rounded-lg transition-colors cursor-pointer"
              >
                <span>{submitting ? 'Verifying credentials...' : `Sign In as ${selectedRole}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Demo Credentials Directory */}
            <div className="mt-7 pt-6 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold text-slate-700">
                  Demo Access Accounts
                </p>
                <span className="text-xs text-slate-500 font-mono">
                  {apiBaseUrl ? 'API + Demo Fallback' : 'Interactive Demo Mode'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.username}
                    type="button"
                    onClick={() => handleQuickFill(acct)}
                    className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#D85222]/50 hover:bg-[#FFF4EF]/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#0F1E3D] truncate">
                        {acct.label}
                      </span>
                      <span className="text-[11px] font-mono text-[#D85222] shrink-0">
                        {acct.username}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{acct.subtitle}</p>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Default demo password for all accounts:{' '}
                <code className="font-mono font-medium text-[#0F1E3D]">password123</code>. Any
                newly registered member can also log in using their Member ID.
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            Department of Computer Science &amp; Engineering · VVITU Central Library
          </p>
        </div>
      </main>
    </div>
  );
}
