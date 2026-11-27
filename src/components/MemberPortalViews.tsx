import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Printer,
  ReceiptIndianRupee,
  CalendarClock,
  Mail,
  Phone,
  Building2,
  UserCheck,
} from 'lucide-react';
import { FinePayment, Member, Membership, UserAccount } from '../types';
import { getDaysUntilExpiry } from '../data/seedData';
import {
  formatCurrencyINR,
  formatReadableDate,
  getMemberFineSummary,
  getMemberLatestMembership,
} from '../services/libraryStore';

const VVITU_LOGO_PATH = '/assets/aistudio/VVITU_logo_cropped_12ec5b66.png';

interface MemberPortalProps {
  user: UserAccount;
  member?: Member;
  memberships: Membership[];
  fines: FinePayment[];
}

export function MemberProfileView({ user, member, memberships }: MemberPortalProps) {
  const [logoError, setLogoError] = useState(false);
  const latest = member ? getMemberLatestMembership(member.Member_ID, memberships) : undefined;

  if (!member) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-base font-bold text-[#0F1E3D]">Member Profile Not Linked</p>
        <p className="text-sm text-slate-600 mt-1">
          Account <span className="font-mono">{user.Username}</span> is not linked to a record in
          the Member table. Please contact the VVITU Librarian.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">Personal Profile</h1>
          <p className="text-sm text-slate-600 mt-1">
            Official library member record registered at VVITU Central Library
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Member Card</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Institutional Digital Library Member Card */}
        <section className="xl:col-span-5 bg-[#0F1E3D] text-white rounded-xl overflow-hidden border border-[#0F1E3D]">
          <div className="px-6 py-5 bg-white text-[#0F1E3D] flex items-center justify-between gap-3 border-b border-slate-200">
            <div className="flex items-center gap-3">
              {!logoError ? (
                <img
                  src={VVITU_LOGO_PATH}
                  alt="VVITU University Logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-10 w-auto object-contain"
                />
              ) : (
                <span className="font-bold text-[#D85222]">VVITU</span>
              )}
              <div>
                <p className="text-xs font-bold text-[#0F1E3D] leading-tight">VVITU Central Library</p>
                <p className="text-[11px] text-slate-500">Official Member Identity Card</p>
              </div>
            </div>
            <span
              className={`text-xs font-bold ${
                latest?.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {latest ? latest.Status : 'Unassigned'}
            </span>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <p className="text-xs text-[#F27A4B] font-semibold">{member.Member_Type} Member</p>
              <h2 className="text-2xl font-bold text-white mt-0.5">{member.Member_Name}</h2>
              <p className="text-sm font-mono text-slate-300 mt-1">{member.Member_ID}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15 text-xs">
              <div>
                <p className="text-slate-400">Department</p>
                <p className="font-semibold text-white mt-0.5">{member.Department}</p>
              </div>
              <div>
                <p className="text-slate-400">Membership ID</p>
                <p className="font-mono font-semibold text-white mt-0.5">
                  {latest?.Membership_ID || 'Not Issued'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Valid From</p>
                <p className="font-mono text-slate-200 mt-0.5">
                  {latest ? formatReadableDate(latest.Start_Date) : '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Valid Until</p>
                <p className="font-mono text-slate-200 mt-0.5">
                  {latest ? formatReadableDate(latest.Expiry_Date) : '—'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Full Registered Fields */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-[#0F1E3D]">Registered Member Information</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            To update contact details or department records, please contact the VVITU Librarian.
          </p>

          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="pb-4 border-b border-slate-100">
              <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>Member ID</span>
              </dt>
              <dd className="mt-1.5 text-sm font-mono font-semibold text-[#0F1E3D]">
                {member.Member_ID}
              </dd>
            </div>

            <div className="pb-4 border-b border-slate-100">
              <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span>Department &amp; Type</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#0F1E3D]">
                {member.Department} · {member.Member_Type}
              </dd>
            </div>

            <div className="pb-4 border-b border-slate-100">
              <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>University Email</span>
              </dt>
              <dd className="mt-1.5 text-sm font-medium text-[#0F1E3D] break-all">
                {member.Email}
              </dd>
            </div>

            <div className="pb-4 border-b border-slate-100">
              <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>Phone Number</span>
              </dt>
              <dd className="mt-1.5 text-sm font-mono font-medium text-[#0F1E3D] tabular-nums">
                {member.Phone}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

export function MemberStatusView({ member, memberships }: MemberPortalProps) {
  const memberHistory = member
    ? memberships
        .filter((ms) => ms.Member_ID === member.Member_ID)
        .sort((a, b) => b.Expiry_Date.localeCompare(a.Expiry_Date))
    : [];

  const latest = memberHistory[0];
  const daysLeft = latest ? getDaysUntilExpiry(latest.Expiry_Date) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">Membership Status</h1>
        <p className="text-sm text-slate-600 mt-1">
          Verify your current library membership validity and view historical membership records
        </p>
      </div>

      {latest ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <p className="text-xs font-mono text-slate-500">Current Record: {latest.Membership_ID}</p>
              <h2
                className={`text-2xl font-bold mt-1 flex items-center gap-2 ${
                  latest.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {latest.Status === 'Active' ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
                <span>Membership {latest.Status}</span>
              </h2>
            </div>
            <div className="text-sm sm:text-right">
              <p className="text-xs text-slate-500">Validity Countdown</p>
              <p className="font-mono font-bold text-[#0F1E3D] tabular-nums mt-0.5">
                {latest.Status === 'Expired'
                  ? `Expired ${Math.abs(daysLeft)} days ago`
                  : `${daysLeft} days remaining`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 text-sm">
            <div>
              <p className="text-xs text-slate-500">Start Date</p>
              <p className="mt-1 font-mono font-semibold text-[#0F1E3D] tabular-nums">
                {formatReadableDate(latest.Start_Date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Expiry Date</p>
              <p className="mt-1 font-mono font-semibold text-[#0F1E3D] tabular-nums">
                {formatReadableDate(latest.Expiry_Date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Renewal Procedure</p>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Present your VVITU ID card at the Central Library desk before the expiry date for
                instant renewal.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-2 text-base font-bold text-[#0F1E3D]">No Membership Issued</p>
          <p className="text-xs text-slate-500 mt-1">
            Contact the VVITU Central Library desk to activate your membership.
          </p>
        </div>
      )}

      {/* Historical Membership Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-[#0F1E3D]">Membership History</h2>
        </div>
        {memberHistory.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No membership records on file.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-6">Membership ID</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {memberHistory.map((ms) => (
                  <tr key={ms.Membership_ID}>
                    <td className="py-3 px-6 font-mono text-xs font-semibold text-[#0F1E3D]">
                      {ms.Membership_ID}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {formatReadableDate(ms.Start_Date)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {formatReadableDate(ms.Expiry_Date)}
                    </td>
                    <td className="py-3 px-6">
                      <span
                        className={`text-xs font-semibold ${
                          ms.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {ms.Status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function MemberFinesView({ member, fines }: MemberPortalProps) {
  const memberFines = member
    ? fines
        .filter((f) => f.Member_ID === member.Member_ID)
        .sort((a, b) => b.Fine_Date.localeCompare(a.Fine_Date))
    : [];

  const summary = member
    ? getMemberFineSummary(member.Member_ID, fines)
    : { pendingCount: 0, pendingAmount: 0, paidAmount: 0, totalCount: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">Fine Details</h1>
        <p className="text-sm text-slate-600 mt-1">
          Transparent ledger of all fine assessments and payment statuses linked to your Member ID
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending Balance</p>
          <p
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              summary.pendingAmount > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {formatCurrencyINR(summary.pendingAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.pendingCount} unpaid {summary.pendingCount === 1 ? 'record' : 'records'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Paid</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F1E3D]">
            {formatCurrencyINR(summary.paidAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Settled at VVITU Library Desk</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Clearance Status</p>
          <p
            className={`mt-2 text-xl font-bold ${
              summary.pendingAmount === 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {summary.pendingAmount === 0 ? 'No Dues' : 'Payment Required'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Pay pending fines at library counter</p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-[#0F1E3D]">Fine Payment Ledger</h2>
        </div>
        {memberFines.length === 0 ? (
          <div className="p-10 text-center">
            <ReceiptIndianRupee className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="mt-2 text-sm font-bold text-[#0F1E3D]">No Fine Records</p>
            <p className="text-xs text-slate-500 mt-1">
              You have a clean library record with zero fine assessments.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-6">Fine ID</th>
                  <th className="py-3 px-4">Fine Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-6">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {memberFines.map((fine) => (
                  <tr key={fine.Fine_ID}>
                    <td className="py-3 px-6 font-mono text-xs font-semibold text-[#0F1E3D]">
                      {fine.Fine_ID}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {formatReadableDate(fine.Fine_Date)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {fine.Note || 'Library fine assessment'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm font-semibold text-[#0F1E3D] tabular-nums">
                      {formatCurrencyINR(fine.Amount)}
                    </td>
                    <td className="py-3 px-6">
                      <span
                        className={`text-xs font-semibold ${
                          fine.Payment_Status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {fine.Payment_Status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
