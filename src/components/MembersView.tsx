import React, { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  Pencil,
  Trash2,
  Eye,
  X,
  Download,
  LayoutGrid,
  List,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { FinePayment, Member, Membership, MemberType, Role } from '../types';
import { formatISODate, VVITU_DEPARTMENTS } from '../data/seedData';
import {
  addMonthsToDate,
  exportMembersToCSV,
  formatCurrencyINR,
  formatReadableDate,
  getMemberFineSummary,
  getMemberLatestMembership,
  validateMemberInput,
} from '../services/libraryStore';

interface MembersViewProps {
  role: Role;
  members: Member[];
  memberships: Membership[];
  fines: FinePayment[];
  initialShowRegister?: boolean;
  onRegisterMember: (
    member: Member,
    issueInitialMembership: boolean,
    durationMonths: number
  ) => void;
  onUpdateMember: (updated: Member) => void;
  onDeleteMember: (memberId: string) => void;
  onQuickRenew: (membership: Membership) => void;
  onOpenIssueMembership: (memberId: string) => void;
}

export function MembersView({
  role,
  members,
  memberships,
  fines,
  initialShowRegister = false,
  onRegisterMember,
  onUpdateMember,
  onDeleteMember,
  onQuickRenew,
  onOpenIssueMembership,
}: MembersViewProps) {
  const canMutate = role === 'Librarian' || role === 'Administrator';

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | MemberType>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Expired' | 'None'>('All');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Modals & Drawer state
  const [showFormModal, setShowFormModal] = useState(initialShowRegister);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [inspectMember, setInspectMember] = useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  // Form state
  const [formMemberId, setFormMemberId] = useState('');
  const [formName, setFormName] = useState('');
  const [formDept, setFormDept] = useState<string>('CSE');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formType, setFormType] = useState<MemberType>('Student');
  const [issueMembership, setIssueMembership] = useState(true);
  const [membershipDuration, setMembershipDuration] = useState<number>(12);
  const [formError, setFormError] = useState<string | null>(null);

  const openRegisterModal = () => {
    setEditingMember(null);
    setFormMemberId('');
    setFormName('');
    setFormDept('CSE (Data Science)');
    setFormEmail('');
    setFormPhone('');
    setFormType('Student');
    setIssueMembership(true);
    setMembershipDuration(12);
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setFormMemberId(member.Member_ID);
    setFormName(member.Member_Name);
    setFormDept(member.Department);
    setFormEmail(member.Email);
    setFormPhone(member.Phone);
    setFormType(member.Member_Type);
    setFormError(null);
    setShowFormModal(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate: Member = {
      Member_ID: formMemberId.trim(),
      Member_Name: formName.trim(),
      Department: formDept.trim(),
      Email: formEmail.trim(),
      Phone: formPhone.replace(/\s+/g, ''),
      Member_Type: formType,
    };

    const validation = validateMemberInput(candidate, members, Boolean(editingMember));
    if (!validation.valid) {
      setFormError(validation.error || 'Please check the form fields.');
      return;
    }

    if (editingMember) {
      onUpdateMember(candidate);
      if (inspectMember?.Member_ID === candidate.Member_ID) {
        setInspectMember(candidate);
      }
    } else {
      onRegisterMember(candidate, issueMembership, membershipDuration);
    }
    setShowFormModal(false);
    setFormError(null);
  };

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((member) => {
      const matchesQuery =
        !q ||
        member.Member_ID.toLowerCase().includes(q) ||
        member.Member_Name.toLowerCase().includes(q) ||
        member.Email.toLowerCase().includes(q) ||
        member.Department.toLowerCase().includes(q);

      const matchesType = typeFilter === 'All' || member.Member_Type === typeFilter;
      const matchesDept = deptFilter === 'All' || member.Department === deptFilter;

      const latest = getMemberLatestMembership(member.Member_ID, memberships);
      const currentStatus = latest ? latest.Status : 'None';
      const matchesStatus = statusFilter === 'All' || currentStatus === statusFilter;

      return matchesQuery && matchesType && matchesDept && matchesStatus;
    });
  }, [members, memberships, query, typeFilter, deptFilter, statusFilter]);

  const inspectedMemberships = useMemo(
    () =>
      inspectMember
        ? memberships
            .filter((ms) => ms.Member_ID === inspectMember.Member_ID)
            .sort((a, b) => b.Expiry_Date.localeCompare(a.Expiry_Date))
        : [],
    [inspectMember, memberships]
  );

  const inspectedFines = useMemo(
    () =>
      inspectMember
        ? fines
            .filter((f) => f.Member_ID === inspectMember.Member_ID)
            .sort((a, b) => b.Fine_Date.localeCompare(a.Fine_Date))
        : [],
    [inspectMember, fines]
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
            {initialShowRegister ? 'Register & Manage Members' : 'Member Directory'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {members.length} registered members in the VVITU Member table · Search, update, or
            inspect records
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportMembersToCSV(filteredMembers, memberships, fines)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          {canMutate && (
            <button
              type="button"
              onClick={openRegisterModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Member ID, name, department, or email..."
            aria-label="Search library members"
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-[#0F1E3D] placeholder:text-slate-400 focus:bg-white focus:border-[#D85222] focus:ring-2 focus:ring-[#D85222]/15 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Type segmented filter */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
            {(['All', 'Student', 'Faculty'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === t
                    ? 'bg-white text-[#0F1E3D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1E3D]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Department filter */}
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
          >
            <option value="All">All Departments</option>
            {VVITU_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {/* Membership Status filter */}
          <select
            aria-label="Filter by membership status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active Membership</option>
            <option value="Expired">Expired Membership</option>
            <option value="None">No Membership</option>
          </select>

          {/* Table / Card toggle */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-[#0F1E3D] shadow-xs' : 'text-slate-500'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card grid view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'cards' ? 'bg-white text-[#0F1E3D] shadow-xs' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results View */}
      {filteredMembers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-bold text-[#0F1E3D]">No matching members found</p>
          <p className="text-sm text-slate-500 mt-1">
            Adjust your search query or filters, or register a new library member.
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setTypeFilter('All');
                setDeptFilter('All');
                setStatusFilter('All');
              }}
              className="px-4 py-2 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Clear Filters
            </button>
            {canMutate && (
              <button
                type="button"
                onClick={openRegisterModal}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg cursor-pointer"
              >
                Register Member
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-5">Member ID</th>
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Department / Type</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Membership</th>
                  <th className="py-3 px-4 text-right">Pending Fines</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMembers.map((member) => {
                  const latest = getMemberLatestMembership(member.Member_ID, memberships);
                  const fineSummary = getMemberFineSummary(member.Member_ID, fines);
                  return (
                    <tr
                      key={member.Member_ID}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-xs font-semibold text-[#0F1E3D] whitespace-nowrap">
                        {member.Member_ID}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F1E3D] leading-tight">
                          {member.Member_Name}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <span className="font-medium text-[#0F1E3D]">{member.Department}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{member.Member_Type}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <p className="truncate max-w-[190px]">{member.Email}</p>
                        <p className="font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {member.Phone}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {latest ? (
                          <div>
                            <p
                              className={`text-xs font-semibold ${
                                latest.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {latest.Status}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                              Exp: {formatReadableDate(latest.Expiry_Date)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not Issued</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            fineSummary.pendingAmount > 0
                              ? 'font-semibold text-amber-700'
                              : 'text-slate-500'
                          }
                        >
                          {formatCurrencyINR(fineSummary.pendingAmount)}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectMember(member)}
                            title="Inspect member record"
                            aria-label={`View ${member.Member_Name}`}
                            className="p-2 text-slate-500 hover:text-[#0F1E3D] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canMutate && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(member)}
                                title="Update member details"
                                aria-label={`Edit ${member.Member_Name}`}
                                className="p-2 text-slate-500 hover:text-[#D85222] hover:bg-[#FFF4EF] rounded-md transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(member)}
                                title="Delete member"
                                aria-label={`Delete ${member.Member_Name}`}
                                className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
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
      ) : (
        /* Libib-inspired Clean Directory Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredMembers.map((member) => {
            const latest = getMemberLatestMembership(member.Member_ID, memberships);
            const fineSummary = getMemberFineSummary(member.Member_ID, fines);
            return (
              <article
                key={member.Member_ID}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-slate-500">{member.Member_ID}</p>
                      <h3 className="text-base font-bold text-[#0F1E3D] mt-0.5 truncate">
                        {member.Member_Name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {member.Department} · {member.Member_Type}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        latest?.Status === 'Active'
                          ? 'text-emerald-700'
                          : latest?.Status === 'Expired'
                          ? 'text-red-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {latest ? latest.Status : 'No Pass'}
                    </span>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <p className="truncate">{member.Email}</p>
                    <p className="font-mono tabular-nums">{member.Phone}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500">
                        Expiry:{' '}
                        <strong className="font-mono text-[#0F1E3D]">
                          {latest ? formatReadableDate(latest.Expiry_Date) : '—'}
                        </strong>
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          fineSummary.pendingAmount > 0 ? 'text-amber-700' : 'text-slate-500'
                        }`}
                      >
                        Due: {formatCurrencyINR(fineSummary.pendingAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectMember(member)}
                    className="text-xs font-semibold text-[#0F1E3D] hover:text-[#D85222] transition-colors cursor-pointer"
                  >
                    Inspect Record
                  </button>
                  {canMutate && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(member)}
                        className="text-xs font-medium text-slate-600 hover:text-[#D85222] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Register / Update Member Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-modal-title"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 id="member-modal-title" className="text-lg font-bold text-[#0F1E3D]">
                  {editingMember ? 'Update Member Details' : 'Register New Library Member'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingMember
                    ? `Editing record ${editingMember.Member_ID}`
                    : 'Adds a new record to the Member table in VVITU Library'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3.5 py-2.5 text-xs"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Member ID *
                  </label>
                  <input
                    type="text"
                    value={formMemberId}
                    onChange={(e) => setFormMemberId(e.target.value)}
                    disabled={Boolean(editingMember)}
                    placeholder="e.g. 2025DADBT10175"
                    required
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white disabled:bg-slate-100 border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Member Type *
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as MemberType)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                  >
                    <option value="Student">Student</option>
                    <option value="Faculty">Faculty</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Member Name *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Full name of student or faculty"
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department *
                  </label>
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                  >
                    {VVITU_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phone Number (10 digits) *
                  </label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="9848012345"
                    required
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  University Email *
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="name@vvitu.ac.in"
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D] focus:border-[#D85222]"
                />
              </div>

              {!editingMember && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F1E3D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={issueMembership}
                      onChange={(e) => setIssueMembership(e.target.checked)}
                      className="rounded border-slate-300 text-[#D85222] focus:ring-[#D85222]"
                    />
                    <span>Automatically issue an initial Active Membership</span>
                  </label>

                  {issueMembership && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs">
                      <span className="text-slate-600">
                        Validity Term:{' '}
                        <strong className="font-mono text-[#0F1E3D]">
                          {formatReadableDate(formatISODate(new Date()))} →{' '}
                          {formatReadableDate(
                            addMonthsToDate(formatISODate(new Date()), membershipDuration)
                          )}
                        </strong>
                      </span>
                      <select
                        aria-label="Initial membership duration"
                        value={membershipDuration}
                        onChange={(e) => setMembershipDuration(Number(e.target.value))}
                        className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs font-semibold text-[#0F1E3D]"
                      >
                        <option value={6}>6 Months</option>
                        <option value={12}>1 Year</option>
                        <option value={24}>2 Years</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors cursor-pointer"
                >
                  {editingMember ? 'Save Changes' : 'Register Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-[#0F1E3D]">Delete Member Record</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Are you sure you want to permanently remove{' '}
              <strong className="text-[#0F1E3D]">{deleteTarget.Member_Name}</strong> (
              <span className="font-mono text-xs">{deleteTarget.Member_ID}</span>)? Linked
              membership and fine records will also be removed.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteMember(deleteTarget.Member_ID);
                  if (inspectMember?.Member_ID === deleteTarget.Member_ID) {
                    setInspectMember(null);
                  }
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Member Inspection Drawer */}
      {inspectMember && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F1E3D]/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Member details drawer"
            className="bg-white w-full max-w-lg h-full overflow-y-auto border-l border-slate-200 shadow-2xl flex flex-col"
          >
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 sticky top-0 bg-white z-10">
              <div>
                <p className="text-xs font-mono text-[#D85222] font-semibold">
                  {inspectMember.Member_ID}
                </p>
                <h2 className="text-xl font-bold text-[#0F1E3D] mt-0.5">
                  {inspectMember.Member_Name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {inspectMember.Department} · {inspectMember.Member_Type}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectMember(null)}
                aria-label="Close member details"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Personal Info */}
              <section>
                <h3 className="text-xs font-semibold text-slate-500 mb-3">Member Details</h3>
                <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm border-y border-slate-100 py-4">
                  <div>
                    <dt className="text-xs text-slate-500">Email</dt>
                    <dd className="font-medium text-[#0F1E3D] mt-0.5 break-all">
                      {inspectMember.Email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Phone</dt>
                    <dd className="font-mono text-[#0F1E3D] mt-0.5 tabular-nums">
                      {inspectMember.Phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Department</dt>
                    <dd className="font-medium text-[#0F1E3D] mt-0.5">
                      {inspectMember.Department}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Category</dt>
                    <dd className="font-medium text-[#0F1E3D] mt-0.5">
                      {inspectMember.Member_Type}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Memberships */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-slate-500">
                    Membership Records ({inspectedMemberships.length})
                  </h3>
                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = inspectMember.Member_ID;
                        setInspectMember(null);
                        onOpenIssueMembership(targetId);
                      }}
                      className="text-xs font-semibold text-[#D85222] hover:underline cursor-pointer"
                    >
                      + Issue Membership
                    </button>
                  )}
                </div>

                {inspectedMemberships.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No membership issued for this member yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border-y border-slate-100">
                    {inspectedMemberships.map((ms) => (
                      <div key={ms.Membership_ID} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#0F1E3D]">
                            {ms.Membership_ID}
                          </p>
                          <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                            {formatReadableDate(ms.Start_Date)} →{' '}
                            {formatReadableDate(ms.Expiry_Date)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-semibold ${
                              ms.Status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {ms.Status}
                          </span>
                          {canMutate && (
                            <button
                              type="button"
                              onClick={() => onQuickRenew(ms)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D85222] hover:underline cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Renew</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Fines */}
              <section>
                <h3 className="text-xs font-semibold text-slate-500 mb-3">
                  Fine Payment History ({inspectedFines.length})
                </h3>
                {inspectedFines.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No fine payments recorded for this member.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border-y border-slate-100">
                    {inspectedFines.map((fine) => (
                      <div key={fine.Fine_ID} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-semibold text-[#0F1E3D]">
                            {fine.Fine_ID} · {formatReadableDate(fine.Fine_Date)}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {fine.Note || 'Library fine'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-xs font-semibold text-[#0F1E3D] tabular-nums">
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

            {canMutate && (
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openEditModal(inspectMember)}
                  className="px-4 py-2 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Edit Member Info
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(inspectMember)}
                  className="px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  Delete Member
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
