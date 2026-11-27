import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  CheckCircle2,
  RotateCcw,
  ReceiptIndianRupee,
  X,
  AlertCircle,
  Printer,
} from 'lucide-react';
import { FinePayment, Member, PaymentStatus, Role } from '../types';
import { formatISODate } from '../data/seedData';
import {
  formatCurrencyINR,
  formatReadableDate,
  validateFineInput,
} from '../services/libraryStore';

interface FinesViewProps {
  role: Role;
  members: Member[];
  fines: FinePayment[];
  onRecordFine: (
    memberId: string,
    amount: number,
    fineDate: string,
    paymentStatus: PaymentStatus,
    note: string
  ) => void;
  onUpdatePaymentStatus: (fineId: string, nextStatus: PaymentStatus) => void;
}

export function FinesView({
  role,
  members,
  fines,
  onRecordFine,
  onUpdatePaymentStatus,
}: FinesViewProps) {
  const canMutate = role === 'Librarian' || role === 'Administrator';
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');

  // Record Fine modal
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [memberId, setMemberId] = useState(members[0]?.Member_ID || '');
  const [amountInput, setAmountInput] = useState('50');
  const [fineDate, setFineDate] = useState(formatISODate(new Date()));
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Pending');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Receipt modal
  const [receiptFine, setReceiptFine] = useState<FinePayment | null>(null);

  const memberLookup = useMemo(() => {
    const map = new Map<string, Member>();
    for (const m of members) map.set(m.Member_ID, m);
    return map;
  }, [members]);

  const totals = useMemo(() => {
    let pendingAmount = 0;
    let paidAmount = 0;
    let pendingCount = 0;
    let paidCount = 0;
    for (const f of fines) {
      if (f.Payment_Status === 'Pending') {
        pendingAmount += f.Amount;
        pendingCount += 1;
      } else {
        paidAmount += f.Amount;
        paidCount += 1;
      }
    }
    return {
      totalAmount: pendingAmount + paidAmount,
      pendingAmount,
      paidAmount,
      pendingCount,
      paidCount,
    };
  }, [fines]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fines
      .filter((f) => {
        const member = memberLookup.get(f.Member_ID);
        const matchesQuery =
          !q ||
          f.Fine_ID.toLowerCase().includes(q) ||
          f.Member_ID.toLowerCase().includes(q) ||
          (member?.Member_Name.toLowerCase().includes(q) ?? false) ||
          (f.Note?.toLowerCase().includes(q) ?? false);
        const matchesStatus = statusFilter === 'All' || f.Payment_Status === statusFilter;
        return matchesQuery && matchesStatus;
      })
      .sort((a, b) => b.Fine_Date.localeCompare(a.Fine_Date));
  }, [fines, memberLookup, query, statusFilter]);

  const openRecordModal = () => {
    setMemberId(members[0]?.Member_ID || '');
    setAmountInput('50');
    setFineDate(formatISODate(new Date()));
    setPaymentStatus('Pending');
    setNote('');
    setFormError(null);
    setShowRecordModal(true);
  };

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountInput);
    if (!memberId) {
      setFormError('Please select a member.');
      return;
    }
    const validation = validateFineInput(numericAmount, fineDate);
    if (!validation.valid) {
      setFormError(validation.error || 'Invalid fine details.');
      return;
    }
    onRecordFine(memberId, numericAmount, fineDate, paymentStatus, note.trim());
    setShowRecordModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E3D] tracking-tight">
            Fines &amp; Payment Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Record library fines and track Paid or Pending payment statuses in Fine_Payment
          </p>
        </div>
        {canMutate && (
          <button
            type="button"
            onClick={openRecordModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Fine</span>
          </button>
        )}
      </div>

      {/* 3-Column Financial Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Outstanding Pending Fines</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {formatCurrencyINR(totals.pendingAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{totals.pendingCount} unpaid records</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Collected / Paid Fines</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatCurrencyINR(totals.paidAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{totals.paidCount} settled records</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Fines Recorded</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F1E3D]">
            {formatCurrencyINR(totals.totalAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{fines.length} total ledger entries</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'All', label: `All (${fines.length})` },
              { id: 'Pending', label: `Pending (${totals.pendingCount})` },
              { id: 'Paid', label: `Paid (${totals.paidCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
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
            placeholder="Search Fine ID, Member ID, or name..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-[#0F1E3D] focus:bg-white focus:border-[#D85222]"
          />
        </div>
      </div>

      {/* Fines Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <ReceiptIndianRupee className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-bold text-[#0F1E3D]">No fine records found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting the payment status filter or search query.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-5">Fine ID</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Fine Date</th>
                  <th className="py-3 px-4">Reason / Note</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Payment Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((fine) => {
                  const member = memberLookup.get(fine.Member_ID);
                  return (
                    <tr key={fine.Fine_ID} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-semibold text-[#0F1E3D] whitespace-nowrap">
                        {fine.Fine_ID}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F1E3D] leading-tight">
                          {member?.Member_Name || fine.Member_ID}
                        </p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">{fine.Member_ID}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {formatReadableDate(fine.Fine_Date)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[220px] truncate">
                        {fine.Note || 'Library fine assessment'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-semibold text-[#0F1E3D] tabular-nums whitespace-nowrap">
                        {formatCurrencyINR(fine.Amount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            fine.Payment_Status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {fine.Payment_Status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReceiptFine(fine)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1E3D] hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            Receipt
                          </button>
                          {canMutate &&
                            (fine.Payment_Status === 'Pending' ? (
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(fine.Fine_ID, 'Paid')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Paid</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(fine.Fine_ID, 'Pending')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Mark Pending</span>
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Fine Modal */}
      {showRecordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F1E3D]">Record Fine Assessment</h2>
              <button
                type="button"
                onClick={() => setShowRecordModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Member *
                </label>
                <select
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                >
                  {members.map((m) => (
                    <option key={m.Member_ID} value={m.Member_ID}>
                      {m.Member_ID} — {m.Member_Name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Fine Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Fine Date *
                  </label>
                  <input
                    type="date"
                    value={fineDate}
                    onChange={(e) => setFineDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Status *
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason / Remarks
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Late membership renewal administrative fee"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F1E3D]"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#D85222] hover:bg-[#BF4418] rounded-lg cursor-pointer"
                >
                  Save Fine Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fine Receipt Modal */}
      {receiptFine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1E3D]/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden"
          >
            <div className="bg-[#0F1E3D] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#F27A4B] font-semibold">VVITU Central Library</p>
                <h2 className="text-base font-bold mt-0.5">Fine Payment Statement</h2>
              </div>
              <button
                type="button"
                onClick={() => setReceiptFine(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-slate-500">Fine ID</span>
                <span className="font-mono font-semibold text-[#0F1E3D]">
                  {receiptFine.Fine_ID}
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-slate-500">Member</span>
                <span className="font-semibold text-[#0F1E3D] text-right">
                  {memberLookup.get(receiptFine.Member_ID)?.Member_Name || receiptFine.Member_ID}
                  <span className="block text-xs font-mono font-normal text-slate-500">
                    {receiptFine.Member_ID}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-slate-500">Recorded Date</span>
                <span className="font-mono text-[#0F1E3D]">
                  {formatReadableDate(receiptFine.Fine_Date)}
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-slate-500">Amount</span>
                <span className="font-mono font-bold text-lg text-[#0F1E3D] tabular-nums">
                  {formatCurrencyINR(receiptFine.Amount)}
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-slate-500">Payment Status</span>
                <span
                  className={`font-semibold ${
                    receiptFine.Payment_Status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {receiptFine.Payment_Status}
                </span>
              </div>
              {receiptFine.Note && (
                <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
                  <span className="font-semibold text-slate-700">Note:</span> {receiptFine.Note}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptFine(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] hover:bg-[#162A52] rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
