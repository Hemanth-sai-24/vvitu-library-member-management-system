import {
  Users,
  BadgeCheck,
  AlertTriangle,
  ReceiptIndianRupee,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  UserPlus,
  CalendarClock,
  IdCard,
  Activity,
} from 'lucide-react';
import {
  ActivityLog,
  FinePayment,
  Member,
  Membership,
  NavSection,
  UserAccount,
} from '../types';
import { getDaysUntilExpiry } from '../data/seedData';
import {
  formatCurrencyINR,
  formatDateTime,
  formatReadableDate,
  getMemberFineSummary,
  getMemberLatestMembership,
} from '../services/libraryStore';

interface DashboardViewProps {
  user: UserAccount;
  members: Member[];
  memberships: Membership[];
  fines: FinePayment[];
  users: UserAccount[];
  logs: ActivityLog[];
  onNavigate: (section: NavSection) => void;
  onQuickRenew: (membership: Membership) => void;
  onQuickMarkFinePaid: (fine: FinePayment) => void;
}

export function DashboardView({
  user,
  members,
  memberships,
  fines,
  users,
  logs,
  onNavigate,
  onQuickRenew,
  onQuickMarkFinePaid,
}: DashboardViewProps) {
  // Member Dashboard View
  if (user.Role === 'Member') {
    const memberProfile =
      members.find((m) => m.Member_ID === user.Linked_Member_ID) ||
      members.find((m) => m.Member_ID === user.Username);

    const latestMembership = memberProfile
      ? getMemberLatestMembership(memberProfile.Member_ID, memberships)
      : undefined;

    const fineSummary = memberProfile
      ? getMemberFineSummary(memberProfile.Member_ID, fines)
      : { pendingCount: 0, pendingAmount: 0, paidAmount: 0, totalCount: 0 };

    const memberFines = memberProfile
      ? fines.filter((f) => f.Member_ID === memberProfile.Member_ID)
      : [];

    const daysLeft = latestMembership ? getDaysUntilExpiry(latestMembership.Expiry_Date) : 0;

    // Calculate validity progress bar percentage
    let progressPercent = 0;
    if (latestMembership) {
      const start = new Date(`${latestMembership.Start_Date}T00:00:00`).getTime();
      const end = new Date(`${latestMembership.Expiry_Date}T00:00:00`).getTime();
      const now = Date.now();
      if (end > start) {
        progressPercent = Math.max(0, Math.min(100, Math.round(((now - start) / (end - start)) * 100)));
      }
    }

    return (
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#D85222]">
              VVITU Central Library · Member Portal
            </p>
            <h1 className="text-2xl font-bold text-[#0F1E3D] mt-1">
              Welcome, {memberProfile?.Member_Name || user.Full_Name}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {memberProfile
                ? `${memberProfile.Member_Type} · ${memberProfile.Department} · ID ${memberProfile.Member_ID}`
                : 'View your personal library profile, membership validity, and fine records.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('my-profile')}
              className="px-4 py-2 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              View Profile
            </button>
            <button
              type="button"
              onClick={() => onNavigate('my-membership')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Membership Details
            </button>
          </div>
        </div>

        {/* 3 Member KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Membership Status</span>
              <CalendarClock className="w-4 h-4 text-slate-400" />
            </div>
            <p
              className={`mt-2.5 text-2xl font-bold ${
                latestMembership?.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {latestMembership ? latestMembership.Status : 'Not Issued'}
            </p>
            <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
              {latestMembership
                ? latestMembership.Status === 'Active'
                  ? `Valid until ${formatReadableDate(latestMembership.Expiry_Date)} (${daysLeft} days left)`
                  : `Expired on ${formatReadableDate(latestMembership.Expiry_Date)}`
                : 'Visit library counter to activate'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pending Fines</span>
              <ReceiptIndianRupee className="w-4 h-4 text-slate-400" />
            </div>
            <p
              className={`mt-2.5 text-2xl font-bold font-mono tabular-nums ${
                fineSummary.pendingAmount > 0 ? 'text-amber-700' : 'text-[#0F1E3D]'
              }`}
            >
              {formatCurrencyINR(fineSummary.pendingAmount)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {fineSummary.pendingCount > 0
                ? `${fineSummary.pendingCount} unpaid fine record(s)`
                : 'No pending library dues'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Member Identification</span>
              <IdCard className="w-4 h-4 text-slate-400" />
            </div>
            <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#0F1E3D]">
              {memberProfile?.Member_ID || user.Username}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {memberProfile?.Department || 'VVITU'} · {memberProfile?.Member_Type || 'Member'}
            </p>
          </div>
        </div>

        {/* Validity Timeline + Recent Fine Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F1E3D]">Membership Validity Term</h2>
              {latestMembership && (
                <span className="text-xs font-mono text-slate-500">
                  {latestMembership.Membership_ID}
                </span>
              )}
            </div>

            {latestMembership ? (
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span>
                    Start:{' '}
                    <strong className="font-mono text-[#0F1E3D]">
                      {formatReadableDate(latestMembership.Start_Date)}
                    </strong>
                  </span>
                  <span>
                    Expiry:{' '}
                    <strong className="font-mono text-[#0F1E3D]">
                      {formatReadableDate(latestMembership.Expiry_Date)}
                    </strong>
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      latestMembership.Status === 'Expired'
                        ? 'bg-red-600'
                        : daysLeft <= 30
                        ? 'bg-amber-600'
                        : 'bg-[#D85222]'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  {latestMembership.Status === 'Expired'
                    ? 'Your library membership has expired. Please visit the VVITU Central Library desk to renew your membership.'
                    : daysLeft <= 30
                    ? `Your membership expires in ${daysLeft} days. Consider renewing at the librarian desk before the deadline.`
                    : `Your membership is active with ${daysLeft} days remaining in the current academic term.`}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No active membership record found for your Member ID.
              </p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F1E3D]">Recent Fine Records</h2>
              <button
                type="button"
                onClick={() => onNavigate('my-fines')}
                className="text-xs font-semibold text-[#D85222] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {memberFines.length === 0 ? (
              <div className="mt-6 text-center py-6 border border-dashed border-slate-200 rounded-lg">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                <p className="mt-2 text-sm font-semibold text-[#0F1E3D]">Clear Fine Record</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  You have no recorded library fines on your account.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {memberFines.slice(0, 4).map((fine) => (
                  <div
                    key={fine.Fine_ID}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#0F1E3D]">
                        {fine.Fine_ID} · {formatReadableDate(fine.Fine_Date)}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {fine.Note || 'Library fine assessment'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums font-semibold text-[#0F1E3D]">
                        {formatCurrencyINR(fine.Amount)}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          fine.Payment_Status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {fine.Payment_Status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // Administrator & Librarian Dashboard Metrics
  const studentCount = members.filter((m) => m.Member_Type === 'Student').length;
  const facultyCount = members.filter((m) => m.Member_Type === 'Faculty').length;

  const activeMemberships = memberships.filter((m) => m.Status === 'Active');
  const expiredMemberships = memberships.filter((m) => m.Status === 'Expired');
  const expiringSoonMemberships = activeMemberships.filter((m) => {
    const days = getDaysUntilExpiry(m.Expiry_Date);
    return days >= 0 && days <= 30;
  });

  const pendingFines = fines.filter((f) => f.Payment_Status === 'Pending');
  const totalPendingAmount = pendingFines.reduce((sum, f) => sum + f.Amount, 0);
  const totalPaidAmount = fines
    .filter((f) => f.Payment_Status === 'Paid')
    .reduce((sum, f) => sum + f.Amount, 0);

  const renewalQueue = [...expiredMemberships, ...expiringSoonMemberships]
    .sort((a, b) => a.Expiry_Date.localeCompare(b.Expiry_Date))
    .slice(0, 5);

  const deptMap = new Map<string, number>();
  for (const m of members) {
    deptMap.set(m.Department, (deptMap.get(m.Department) || 0) + 1);
  }
  const deptBreakdown = Array.from(deptMap.entries()).sort((a, b) => b[1] - a[1]);

  const memberNameLookup = (id: string) =>
    members.find((m) => m.Member_ID === id)?.Member_Name || id;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
            {user.Role === 'Administrator'
              ? 'System Administration Overview'
              : 'Library Member Operations Dashboard'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Vasireddy Venkatadri International Technological University · Central Library Records
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {user.Role === 'Librarian' ? (
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register New Member</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('user-accounts')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Manage User Accounts</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Library Members</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2.5 text-3xl font-bold text-[#0F1E3D] font-mono tabular-nums">
            {members.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {studentCount} Students · {facultyCount} Faculty
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Memberships</span>
            <BadgeCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-3xl font-bold text-emerald-700 font-mono tabular-nums">
            {activeMemberships.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {expiringSoonMemberships.length} expiring within 30 days
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Expired Memberships</span>
            <AlertTriangle className="w-4 h-4 text-red-700" />
          </div>
          <p className="mt-2.5 text-3xl font-bold text-red-700 font-mono tabular-nums">
            {expiredMemberships.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-600">Require renewal verification</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Fines</span>
            <ReceiptIndianRupee className="w-4 h-4 text-amber-700" />
          </div>
          <p className="mt-2.5 text-3xl font-bold text-[#0F1E3D] font-mono tabular-nums">
            {formatCurrencyINR(totalPendingAmount)}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {pendingFines.length} pending · {formatCurrencyINR(totalPaidAmount)} collected
          </p>
        </div>
      </div>

      {/* Main 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Renewals & Expiry Priority Table */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F1E3D]">
                Memberships Requiring Renewal Attention
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Expired records and active memberships expiring within 30 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('memberships')}
              className="text-xs font-semibold text-[#D85222] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage all
            </button>
          </div>

          {renewalQueue.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-[#0F1E3D]">
                All memberships are in good standing
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                No expired or expiring memberships found.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 px-5">Member</th>
                    <th className="py-2.5 px-4">Membership ID</th>
                    <th className="py-2.5 px-4">Expiry Date</th>
                    <th className="py-2.5 px-4">Status</th>
                    {user.Role === 'Librarian' && <th className="py-2.5 px-5 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {renewalQueue.map((ms) => {
                    const days = getDaysUntilExpiry(ms.Expiry_Date);
                    return (
                      <tr key={ms.Membership_ID} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-5">
                          <p className="font-semibold text-[#0F1E3D] leading-tight">
                            {memberNameLookup(ms.Member_ID)}
                          </p>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">{ms.Member_ID}</p>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {ms.Membership_ID}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {formatReadableDate(ms.Expiry_Date)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              ms.Status === 'Expired' ? 'text-red-700' : 'text-amber-700'
                            }`}
                          >
                            {ms.Status === 'Expired'
                              ? `Expired (${Math.abs(days)}d ago)`
                              : `Expiring (${days}d left)`}
                          </span>
                        </td>
                        {user.Role === 'Librarian' && (
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onQuickRenew(ms)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#D85222] hover:bg-[#FFF4EF] rounded-md transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Renew +1 Yr</span>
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
        </section>

        {/* Pending Fines Queue */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F1E3D]">Pending Fine Payments</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Unpaid assessments tracked in Fine_Payment table
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fines')}
              className="text-xs font-semibold text-[#D85222] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open ledger
            </button>
          </div>

          {pendingFines.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-[#0F1E3D]">No Pending Fines</p>
              <p className="text-xs text-slate-500 mt-0.5">All recorded fines have been settled.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingFines.slice(0, 5).map((fine) => (
                <div
                  key={fine.Fine_ID}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F1E3D] truncate">
                      {memberNameLookup(fine.Member_ID)}
                    </p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      {fine.Fine_ID} · {formatReadableDate(fine.Fine_Date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold font-mono tabular-nums text-amber-700">
                      {formatCurrencyINR(fine.Amount)}
                    </span>
                    {user.Role === 'Librarian' && (
                      <button
                        type="button"
                        onClick={() => onQuickMarkFinePaid(fine)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom 2-Column Row: Department Distribution + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F1E3D]">Members by Department</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {deptBreakdown.length} departments
            </span>
          </div>
          <div className="mt-5 space-y-3.5">
            {deptBreakdown.map(([dept, count]) => {
              const pct = members.length > 0 ? Math.round((count / members.length) * 100) : 0;
              return (
                <div key={dept}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#0F1E3D]">{dept}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F1E3D] rounded-full"
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#D85222]" />
              <h2 className="text-base font-bold text-[#0F1E3D]">
                Recent System Activity
              </h2>
            </div>
            {user.Role === 'Administrator' && (
              <button
                type="button"
                onClick={() => onNavigate('activity-monitor')}
                className="text-xs font-semibold text-[#D85222] hover:underline cursor-pointer"
              >
                Full audit log ({users.length} accounts)
              </button>
            )}
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {logs.slice(0, 5).map((log) => (
              <div key={log.Log_ID} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F1E3D]">
                    {log.Action}{' '}
                    <span className="font-mono text-xs text-slate-500">· {log.Target_ID}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{log.Details}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-medium text-slate-700">{log.Actor_Username}</p>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                    {formatDateTime(log.Timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
