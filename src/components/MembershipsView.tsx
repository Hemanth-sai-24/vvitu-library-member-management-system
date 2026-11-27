import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  RefreshCw,
  X,
  AlertCircle,
  CalendarCheck2,
} from 'lucide-react';
import { Member, Membership, Role } from '../types';
import { formatISODate, getDaysUntilExpiry } from '../data/seedData';
import {
  addMonthsToDate,
  formatReadableDate,
  validateMembershipInput,
} from '../services/libraryStore';

interface MembershipsViewProps {
  role: Role;
  members: Member[];
  memberships: Membership[];
  preselectedMemberId?: string;
  onIssueMembership: (memberId: string, startDate: string, expiryDate: string) => void;
  onRenewMembership: (membershipId: string, newExpiryDate: string) => void;
}

export function MembershipsView({
  role,
  members,
  memberships,
  preselectedMemberId,
  onIssueMembership,
  onRenewMembership,
}: MembershipsViewProps) {
  const canMutate = role === 'Librarian' || role === 'Administrator';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | 'Active' | 'Expiring' | 'Expired'>('All');

  // Issue Modal state
  const [showIssueModal, setShowIssueModal] = useState(Boolean(preselectedMemberId));
  const [issueMemberId, setIssueMemberId] = useState(
    preselectedMemberId || members[0]?.Member_ID || ''
  );
  const [issueStartDate, setIssueStartDate] = useState(formatISODate(new Date()));
  const [issueExpiryDate, setIssueExpiryDate] = useState(
    addMonthsToDate(formatISODate(new Date()), 12)
  );
  const [issueError, setIssueError] = useState<string | null>(null);

  // Renew Modal state
  const [renewTarget, setRenewTarget] = useState<Membership | null>(null);
  const [renewNewExpiry, setRenewNewExpiry] = useState('');
  const [renewError, setRenewError] = useState<string | null>(null);

  const memberLookup = useMemo(() => {
    const map = new Map<string, Member>();
    for (const m of members) map.set(m.Member_ID, m);
    return map;
  }, [members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memberships
      .filter((ms) => {
        const member = memberLookup.get(ms.Member_ID);
        const matchesQuery =
          !q ||
          ms.Membership_ID.toLowerCase().includes(q) ||
          ms.Member_ID.toLowerCase().includes(q) ||
          (member?.Member_Name.toLowerCase().includes(q) ?? false);

        const daysLeft = getDaysUntilExpiry(ms.Expiry_Date);
        let matchesFilter = true;
        if (filter === 'Active') matchesFilter = ms.Status === 'Active';
        if (filter === 'Expired') matchesFilter = ms.Status === 'Expired';
        if (filter === 'Expiring') {
          matchesFilter = ms.Status === 'Active' && daysLeft >= 0 && daysLeft <= 30;
        }
        return matchesQuery && matchesFilter;
      })
      .sort((a, b) => a.Expiry_Date.localeCompare(b.Expiry_Date));
  }, [memberships, memberLookup, query, filter]);

  const counts = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;
    for (const ms of memberships) {
      if (ms.Status === 'Expired') {
        expired += 1;
      } else {
        active += 1;
        const days = getDaysUntilExpiry(ms.Expiry_Date);
        if (days >= 0 && days <= 30) expiring += 1;
      }
    }
    return { all: memberships.length, active, expiring, expired };
  }, [memberships]);

  const openIssue = () => {
    const today = formatISODate(new Date());
    setIssueMemberId(members[0]?.Member_ID || '');
    setIssueStartDate(today);
    setIssueExpiryDate(addMonthsToDate(today, 12));
    setIssueError(null);
    setShowIssueModal(true);
  };

  const openRenew = (ms: Membership) => {
    setRenewTarget(ms);
    const today = formatISODate(new Date());
    const base = ms.Expiry_Date > today ? ms.Expiry_Date : today;
    setRenewNewExpiry(addMonthsToDate(base, 12));
    setRenewError(null);
  };

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueMemberId) {
      setIssueError('Please select a registered member.');
      return;
    }
    const validation = validateMembershipInput(issueStartDate, issueExpiryDate);
    if (!validation.valid) {
      setIssueError(validation.error || 'Invalid dates.');
      return;
    }
    onIssueMembership(issueMemberId, issueStartDate, issueExpiryDate);
    setShowIssueModal(false);
  };

  const handleRenewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    const today = formatISODate(new Date());
    if (!renewNewExpiry || renewNewExpiry <= today) {
      setRenewError('Renewed expiry date must be a future date.');
      return;
    }
    if (renewNewExpiry <= renewTarget.Expiry_Date) {
      setRenewError('Renewed expiry date must extend beyond the current expiry date.');
      return;
    }
    onRenewMembership(renewTarget.Membership_ID, renewNewExpiry);
    setRenewTarget(null);
  };

  const applyRenewPreset = (months: number) => {
    if (!renewTarget) return;
    const today = formatISODate(new Date());
    const base = renewTarget.Expiry_Date > today ? renewTarget.Expiry_Date : today;
    setRenewNewExpiry(addMonthsToDate(base, months));
    setRenewError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
            Memberships &amp; Renewals
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Issue library memberships, monitor expiry timelines, and process renewals
          </p>
        </div>

        {canMutate && (
          <button
            type="button"
            onClick={openIssue}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Membership</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'All', label: `All (${counts.all})` },
              { id: 'Active', label: `Active (${counts.active})` },
              { id: 'Expiring', label: `Expiring Soon (${counts.expiring})` },
              { id: 'Expired', label: `Expired (${counts.expired})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-[#0F1E3D] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F1E3D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Membership ID or member..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-[#0F1E3D] focus:bg-white focus:border-[#D85222]"
          />
        </div>
      </div>

      {/* Memberships Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarCheck2 className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-bold text-[#0F1E3D]">No memberships match this filter</p>
            <p className="text-xs text-slate-500 mt-1">
              Switch tabs or issue a new membership record.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-5">Membership ID</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Status</th>
                  {canMutate && <th className="py-3 px-5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((ms) => {
                  const member = memberLookup.get(ms.Member_ID);
                  const daysLeft = getDaysUntilExpiry(ms.Expiry_Date);
                  return (
                    <tr key={ms.Membership_ID} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-semibold text-[#0F1E3D] whitespace-nowrap">
                        {ms.Membership_ID}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F1E3D] leading-tight">
                          {member?.Member_Name || ms.Member_ID}
                        </p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                          {ms.Member_ID}
                          {member ? ` · ${member.Department}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {formatReadableDate(ms.Start_Date)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {formatReadableDate(ms.Expiry_Date)}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                        {ms.Status === 'Expired' ? (
                          <span className="text-red-700">{Math.abs(daysLeft)} days overdue</span>
                        ) : daysLeft <= 30 ? (
                          <span className="text-amber-700">{daysLeft} days left</span>
                        ) : (
                          <span className="text-slate-600">{daysLeft} days left</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            ms.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {ms.Status}
                        </span>
                      </td>
                      {canMutate && (
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openRenew(ms)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#D85222] hover:bg-[#FFF4EF] rounded-md transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Renew</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Issue Membership Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F1E3D]">Issue New Membership</h2>
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueSubmit} className="p-6 space-y-4">
              {issueError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{issueError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Member *
                </label>
                <select
                  value={issueMemberId}
                  onChange={(e) => setIssueMemberId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                >
                  {members.map((m) => (
                    <option key={m.Member_ID} value={m.Member_ID}>
                      {m.Member_ID} — {m.Member_Name} ({m.Department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={issueStartDate}
                    onChange={(e) => setIssueStartDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    value={issueExpiryDate}
                    onChange={(e) => setIssueExpiryDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {[6, 12, 24].map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setIssueExpiryDate(addMonthsToDate(issueStartDate, months))}
                    className="px-3 py-1.5 text-xs font-medium text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    {months === 6 ? '6 Months' : months === 12 ? '1 Year' : '2 Years'}
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg cursor-pointer"
                >
                  Issue Membership
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Renew Membership Modal */}
      {renewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0F1E3D]">Renew Membership</h2>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {renewTarget.Membership_ID} · {memberLookup.get(renewTarget.Member_ID)?.Member_Name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRenewSubmit} className="p-6 space-y-4">
              {renewError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{renewError}</span>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1">
                <p className="text-slate-600">
                  Current Expiry Date:{' '}
                  <strong className="font-mono text-[#0F1E3D]">
                    {formatReadableDate(renewTarget.Expiry_Date)}
                  </strong>
                </p>
                <p className="text-slate-600">
                  Current Status:{' '}
                  <strong
                    className={
                      renewTarget.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                    }
                  >
                    {renewTarget.Status}
                  </strong>{' '}
                  → Will update to <strong className="text-emerald-700">Active</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Expiry Date *
                </label>
                <input
                  type="date"
                  value={renewNewExpiry}
                  onChange={(e) => setRenewNewExpiry(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                />
                <div className="flex items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => applyRenewPreset(6)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    +6 Months
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRenewPreset(12)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    +1 Year
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRenewPreset(24)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    +2 Years
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg cursor-pointer"
                >
                  Confirm Renewal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
