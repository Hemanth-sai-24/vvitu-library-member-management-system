import { useMemo, useState } from 'react';
import { Search, RefreshCw, CheckCircle2, AlertTriangle, IdCard } from 'lucide-react';
import { FinePayment, Member, Membership, Role } from '../types';
import { getDaysUntilExpiry } from '../data/seedData';
import {
  formatCurrencyINR,
  formatReadableDate,
  getMemberFineSummary,
  getMemberLatestMembership,
} from '../services/libraryStore';

interface SearchStatusViewProps {
  role: Role;
  currentMemberId?: string;
  members: Member[];
  memberships: Membership[];
  fines: FinePayment[];
  onQuickRenew: (membership: Membership) => void;
}

export function SearchStatusView({
  role,
  currentMemberId,
  members,
  memberships,
  fines,
  onQuickRenew,
}: SearchStatusViewProps) {
  const [query, setQuery] = useState(role === 'Member' && currentMemberId ? currentMemberId : '');
  const canMutate = role === 'Librarian' || role === 'Administrator';

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    // Privacy safeguard: Members can search their own ID/Name or exact Member ID status lookup
    return members.filter((m) => {
      if (role === 'Member' && currentMemberId) {
        return (
          m.Member_ID.toLowerCase() === q ||
          (m.Member_ID === currentMemberId && m.Member_Name.toLowerCase().includes(q))
        );
      }
      return (
        m.Member_ID.toLowerCase().includes(q) ||
        m.Member_Name.toLowerCase().includes(q) ||
        m.Department.toLowerCase().includes(q)
      );
    });
  }, [members, query, role, currentMemberId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
          Search Members &amp; Check Membership Status
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {role === 'Member'
            ? 'Enter your Member ID to verify current membership validity and fine clearance status.'
            : 'Quickly look up any VVITU student or faculty member by Member ID or Member Name.'}
        </p>
      </div>

      {/* Prominent Search Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <label htmlFor="quick-status-search" className="block text-xs font-semibold text-slate-700 mb-2">
          Search by Member ID or Member Name
        </label>
        <div className="relative max-w-2xl">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="quick-status-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              role === 'Member'
                ? 'Enter your Member ID (e.g., 2025DADBT10169)'
                : 'Type Member ID (2025DADBT10169) or Name (Aasritha, Avinash...)'
            }
            className="w-full pl-12 pr-4 py-3 text-base bg-slate-50 border border-slate-300 rounded-lg text-[#0F1E3D] placeholder:text-slate-400 focus:bg-white focus:border-[#D85222] focus:ring-2 focus:ring-[#D85222]/15 transition-colors"
          />
        </div>

        {/* Suggested Sample IDs */}
        {role !== 'Member' && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quick lookup:</span>
            {members.slice(0, 5).map((m) => (
              <button
                key={m.Member_ID}
                type="button"
                onClick={() => setQuery(m.Member_ID)}
                className="font-mono text-[#0F1E3D] hover:text-[#D85222] underline underline-offset-2 cursor-pointer"
              >
                {m.Member_ID} ({m.Member_Name})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Search Results */}
      {!query.trim() ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <IdCard className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-[#0F1E3D]">
            Enter a Member ID or Name to inspect status
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Displays personal profile, membership start/expiry dates, validity status, and pending fines.
          </p>
        </div>
      ) : matches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <AlertTriangle className="w-7 h-7 text-amber-600 mx-auto" />
          <p className="mt-2 text-sm font-bold text-[#0F1E3D]">No matching member found</p>
          <p className="text-xs text-slate-500 mt-1">
            Verify the exact Member ID or spelling and try again.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs font-semibold text-slate-500">
            Showing {matches.length} matching {matches.length === 1 ? 'record' : 'records'}
          </p>
          {matches.map((member) => {
            const latest = getMemberLatestMembership(member.Member_ID, memberships);
            const fineSummary = getMemberFineSummary(member.Member_ID, fines);
            const daysLeft = latest ? getDaysUntilExpiry(latest.Expiry_Date) : 0;

            return (
              <article
                key={member.Member_ID}
                className="bg-white border border-slate-200 rounded-xl p-6"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#D85222]">
                      {member.Member_ID} · {member.Member_Type}
                    </p>
                    <h2 className="text-xl font-bold text-[#0F1E3D] mt-0.5">
                      {member.Member_Name}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      {member.Department} · {member.Email} ·{' '}
                      <span className="font-mono">{member.Phone}</span>
                    </p>
                  </div>

                  {canMutate && latest && (
                    <button
                      type="button"
                      onClick={() => onQuickRenew(latest)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Renew Membership (+1 Yr)</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Membership Status</p>
                    {latest ? (
                      <div className="mt-1">
                        <p
                          className={`font-bold flex items-center gap-1.5 ${
                            latest.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {latest.Status === 'Active' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <AlertTriangle className="w-4 h-4" />
                          )}
                          <span>{latest.Status}</span>
                        </p>
                        <p className="text-xs font-mono text-slate-500 mt-1">
                          {latest.Membership_ID}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 font-semibold text-slate-400">Not Issued</p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Validity Period</p>
                    {latest ? (
                      <div className="mt-1">
                        <p className="font-mono text-xs font-semibold text-[#0F1E3D] tabular-nums">
                          {formatReadableDate(latest.Start_Date)} →{' '}
                          {formatReadableDate(latest.Expiry_Date)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                          {latest.Status === 'Expired'
                            ? `Expired ${Math.abs(daysLeft)} days ago`
                            : `${daysLeft} days remaining`}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-400">—</p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Fine Clearance</p>
                    <p
                      className={`mt-1 font-mono font-bold tabular-nums ${
                        fineSummary.pendingAmount > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {fineSummary.pendingAmount > 0
                        ? `${formatCurrencyINR(fineSummary.pendingAmount)} Pending`
                        : 'Clear (₹0.00 Pending)'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {fineSummary.pendingCount} unpaid · {formatCurrencyINR(fineSummary.paidAmount)}{' '}
                      paid
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
