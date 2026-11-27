import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Download,
  RotateCcw,
  CheckCircle2,
  X,
  AlertCircle,
  Database,
  Server,
  Trash2,
  Pencil,
} from 'lucide-react';
import {
  AccountStatus,
  ActivityLog,
  LibraryDatabaseState,
  Member,
  Role,
  UserAccount,
} from '../types';
import {
  checkPythonBackendHealth,
  exportDatabaseToJSON,
  formatDateTime,
} from '../services/libraryStore';

interface UserAccountsViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  members: Member[];
  onCreateUser: (account: Omit<UserAccount, 'User_ID' | 'Last_Login'>) => void;
  onUpdateUser: (account: UserAccount) => void;
  onDeleteUser: (userId: string) => void;
}

export function UserAccountsView({
  currentUser,
  users,
  members,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
}: UserAccountsViewProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('Librarian');
  const [linkedMemberId, setLinkedMemberId] = useState('');
  const [status, setStatus] = useState<AccountStatus>('Active');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchesQuery =
        !q ||
        u.Username.toLowerCase().includes(q) ||
        u.Full_Name.toLowerCase().includes(q) ||
        u.Email.toLowerCase().includes(q) ||
        u.User_ID.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'All' || u.Role === roleFilter;
      return matchesQuery && matchesRole;
    });
  }, [users, query, roleFilter]);

  const openCreate = () => {
    setEditingUser(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setRole('Librarian');
    setLinkedMemberId('');
    setStatus('Active');
    setPassword('password123');
    setError(null);
    setShowModal(true);
  };

  const openEdit = (user: UserAccount) => {
    setEditingUser(user);
    setUsername(user.Username);
    setFullName(user.Full_Name);
    setEmail(user.Email);
    setRole(user.Role);
    setLinkedMemberId(user.Linked_Member_ID || '');
    setStatus(user.Account_Status);
    setPassword(user.Demo_Password || 'password123');
    setError(null);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (cleanUser.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (!editingUser && users.some((u) => u.Username.toLowerCase() === cleanUser.toLowerCase())) {
      setError(`Username "${cleanUser}" already exists.`);
      return;
    }
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid full name and email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (editingUser) {
      onUpdateUser({
        ...editingUser,
        Username: cleanUser,
        Full_Name: cleanName,
        Email: cleanEmail,
        Role: role,
        Linked_Member_ID: role === 'Member' ? linkedMemberId || undefined : undefined,
        Account_Status: status,
        Demo_Password: password,
      });
    } else {
      onCreateUser({
        Username: cleanUser,
        Full_Name: cleanName,
        Email: cleanEmail,
        Role: role,
        Linked_Member_ID: role === 'Member' ? linkedMemberId || undefined : undefined,
        Account_Status: status,
        Demo_Password: password,
      });
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
            User Account Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Provision and control access for Administrator, Librarian, and Member accounts
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add User Account</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['All', 'Administrator', 'Librarian', 'Member'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                roleFilter === r
                  ? 'bg-white text-[#0F1E3D] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F1E3D]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username, name, or email..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-[#0F1E3D] focus:bg-white focus:border-[#D85222]"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-5">User ID / Username</th>
                <th className="py-3 px-4">Full Name &amp; Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((u) => {
                const isSelf = u.User_ID === currentUser.User_ID;
                return (
                  <tr key={u.User_ID} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 whitespace-nowrap">
                      <p className="font-mono text-xs font-semibold text-[#0F1E3D]">{u.Username}</p>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">{u.User_ID}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F1E3D]">{u.Full_Name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{u.Email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#0F1E3D] whitespace-nowrap">
                      {u.Role}
                      {u.Linked_Member_ID && (
                        <span className="block font-mono text-[11px] text-slate-500">
                          ID: {u.Linked_Member_ID}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          u.Account_Status === 'Active' ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {u.Account_Status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(u.Last_Login)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          title="Edit account"
                          className="p-1.5 text-slate-500 hover:text-[#D85222] hover:bg-[#FFF4EF] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateUser({
                                ...u,
                                Account_Status:
                                  u.Account_Status === 'Active' ? 'Inactive' : 'Active',
                              })
                            }
                            className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-[#0F1E3D] hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            {u.Account_Status === 'Active' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.User_ID)}
                            title="Delete user account"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F1E3D]">
                {editingUser ? 'Edit User Account' : 'Create User Account'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Username *
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={Boolean(editingUser)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-white disabled:bg-slate-100 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Role *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Administrator">Administrator</option>
                    <option value="Librarian">Librarian</option>
                    <option value="Member">Member</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              {role === 'Member' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Link to Member Record
                  </label>
                  <select
                    value={linkedMemberId}
                    onChange={(e) => setLinkedMemberId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="">— Select Member ID —</option>
                    {members.map((m) => (
                      <option key={m.Member_ID} value={m.Member_ID}>
                        {m.Member_ID} — {m.Member_Name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password *
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Account Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AccountStatus)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg cursor-pointer"
                >
                  {editingUser ? 'Save Account' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface ActivityMonitorViewProps {
  db: LibraryDatabaseState;
  logs: ActivityLog[];
  onResetDemoData: () => void;
}

export function ActivityMonitorView({
  db,
  logs,
  onResetDemoData,
}: ActivityMonitorViewProps) {
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [query, setQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      const matchesRole = roleFilter === 'All' || l.Actor_Role === roleFilter;
      const matchesQuery =
        !q ||
        l.Action.toLowerCase().includes(q) ||
        l.Actor_Username.toLowerCase().includes(q) ||
        l.Target_ID.toLowerCase().includes(q) ||
        l.Details.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [logs, roleFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
            System Activity Monitor
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Audit trail of logins, member registrations, renewals, fine updates, and account changes
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportDatabaseToJSON(db)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['All', 'Administrator', 'Librarian', 'Member'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                roleFilter === r
                  ? 'bg-white text-[#0F1E3D] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F1E3D]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter logs by action, actor, or ID..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-[#0F1E3D] focus:bg-white focus:border-[#D85222]"
          />
        </div>
      </div>

      {/* Audit Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target ID</th>
                <th className="py-3 px-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredLogs.map((log) => (
                <tr key={log.Log_ID} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-5 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatDateTime(log.Timestamp)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <p className="text-xs font-semibold text-[#0F1E3D]">{log.Actor_Username}</p>
                    <p className="text-[11px] text-slate-500">{log.Actor_Role}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-[#0F1E3D] whitespace-nowrap">
                    {log.Action}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {log.Target_ID}
                  </td>
                  <td className="py-3 px-5 text-xs text-slate-600 leading-relaxed">
                    {log.Details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#0F1E3D]">Reset Demo Database</h2>
            <p className="text-sm text-slate-600 mt-2">
              This will restore the default VVITU sample members, memberships, fine records, and
              activity logs.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
              >
                Restore Defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface SystemSetupViewProps {
  apiBaseUrl: string;
  onUpdateApiBaseUrl: (url: string) => void;
  db: LibraryDatabaseState;
}

export function SystemSetupView({
  apiBaseUrl,
  onUpdateApiBaseUrl,
  db,
}: SystemSetupViewProps) {
  const [urlInput, setUrlInput] = useState(apiBaseUrl || 'http://localhost:5000/api');
  const [testResult, setTestResult] = useState<{ reachable: boolean; message: string } | null>(
    null
  );
  const [testing, setTesting] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    const result = await checkPythonBackendHealth(urlInput);
    setTestResult(result);
    if (result.reachable) {
      onUpdateApiBaseUrl(urlInput);
    }
    setTesting(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
          Database Design &amp; Python Backend Setup
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          MySQL relational schema (Section 4.3 &amp; 4.4 of Project Report) and Python Flask API
          connectivity
        </p>
      </div>

      {/* Live Backend Connector */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Server className="w-5 h-5 text-[#D85222] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#0F1E3D]">
                Python Backend &amp; MySQL Connection
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                This application runs automatically in self-contained Demo Mode when MySQL/Python is
                not running locally. Start <code className="font-mono">backend/app.py</code> locally
                and verify connectivity below.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-semibold text-[#0F1E3D] shrink-0">
            {apiBaseUrl ? 'API Configured' : 'Demo Mode Active'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="http://localhost:5000/api"
            className="flex-1 px-3.5 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg text-[#0F1E3D]"
          />
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] hover:bg-[#162A52] rounded-lg whitespace-nowrap cursor-pointer"
          >
            {testing ? 'Checking...' : 'Test Python API'}
          </button>
          {apiBaseUrl && (
            <button
              type="button"
              onClick={() => {
                onUpdateApiBaseUrl('');
                setTestResult({
                  reachable: false,
                  message: 'Switched back to self-contained Demo Mode.',
                });
              }}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Use Demo Mode
            </button>
          )}
        </div>

        {testResult && (
          <p
            className={`text-xs font-medium flex items-center gap-1.5 ${
              testResult.reachable ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {testResult.reachable ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{testResult.message}</span>
          </p>
        )}
      </section>

      {/* Exact 3 Core MySQL Tables from Section 4.3 & 4.4 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#0F1E3D] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#D85222]" />
              <span>1. Member Table</span>
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {db.members.length} rows
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-xs font-mono text-slate-700">
            <li>
              <strong className="text-[#0F1E3D]">Member_ID</strong> (PK, VARCHAR)
            </li>
            <li>Member_Name (VARCHAR)</li>
            <li>Department (VARCHAR)</li>
            <li>Email (VARCHAR, UNIQUE)</li>
            <li>Phone (VARCHAR)</li>
            <li>Member_Type (Student | Faculty)</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#0F1E3D] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#D85222]" />
              <span>2. Membership Table</span>
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {db.memberships.length} rows
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-xs font-mono text-slate-700">
            <li>
              <strong className="text-[#0F1E3D]">Membership_ID</strong> (PK, VARCHAR)
            </li>
            <li>Member_ID (FK → Member, 1:M)</li>
            <li>Start_Date (DATE)</li>
            <li>Expiry_Date (DATE)</li>
            <li>Status (Active | Expired)</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#0F1E3D] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#D85222]" />
              <span>3. Fine_Payment Table</span>
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {db.fines.length} rows
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-xs font-mono text-slate-700">
            <li>
              <strong className="text-[#0F1E3D]">Fine_ID</strong> (PK, VARCHAR)
            </li>
            <li>Member_ID (FK → Member, 1:M)</li>
            <li>Amount (DECIMAL 10,2)</li>
            <li>Fine_Date (DATE)</li>
            <li>Payment_Status (Paid | Pending)</li>
          </ul>
        </section>
      </div>

      {/* Deployment Quick Reference */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-[#0F1E3D]">
          Local Deployment Steps (Python + MySQL)
        </h2>
        <ol className="mt-4 space-y-2.5 text-sm text-slate-700 list-decimal list-inside">
          <li>
            Import <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">backend/database.sql</code> into MySQL Server to create the <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">vvitu_library_db</code> database and seed tables.
          </li>
          <li>
            Copy <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">backend/.env.example</code> to <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">backend/.env</code> and enter your MySQL credentials.
          </li>
          <li>
            Install Python dependencies: <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">pip install -r backend/requirements.txt</code>
          </li>
          <li>
            Run the Python API server: <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">python backend/app.py</code> (serves on port 5000).
          </li>
          <li>
            See <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">SETUP_INSTRUCTIONS.md</code> for full configuration details and test cases.
          </li>
        </ol>
      </section>
    </div>
  );
}
