import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  ReceiptText, Search, RotateCcw,
  X, AlertCircle, Eye, Trash2, Users, CheckCircle2
} from 'lucide-react';
import { formatCurrency, formatKolkataDateTime } from '../../lib/formatters';
import { Bill } from '../../types';

interface BillHistoryScreenProps {
  onSelectBill: (bill: Bill) => void;
}

interface CustomerRecord {
  name: string;
  phone?: string;
  total_bills: number;
  total_spent: number;
  last_visit: string;
}

export const BillHistoryScreen: React.FC<BillHistoryScreenProps> = ({ onSelectBill }) => {
  const { bills, cancelBill, getCustomers, deleteCustomer } = useStore();
  const [activeView, setActiveView] = useState<'bills' | 'customers'>('bills');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all'>('all');

  // Cancel Bill Modal
  const [cancellingBill, setCancellingBill] = useState<Bill | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);

  // Customer Management
  const [customerList, setCustomerList] = useState<CustomerRecord[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [deletingCustomer, setDeletingCustomer] = useState<CustomerRecord | null>(null);
  const [isDeletingCustomer, setIsDeletingCustomer] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const loadCustomers = async () => {
    try {
      const data = await getCustomers();
      setCustomerList(data);
    } catch {
      setCustomerList([]);
    }
  };

  useEffect(() => {
    if (activeView === 'customers') {
      loadCustomers();
    }
  }, [activeView, bills]);

  // Date filtering for bills
  const filteredBills = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    const end = new Date(now);

    if (dateFilter === 'today') {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else if (dateFilter === 'yesterday') {
      start.setDate(now.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(now.getDate() - 1);
      end.setHours(23, 59, 59, 999);
    } else if (dateFilter === 'week') {
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else if (dateFilter === 'month') {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    } else if (dateFilter === 'all') {
      start.setFullYear(2020, 0, 1);
    }

    const sTime = start.getTime();
    const eTime = end.getTime();

    return bills.filter((b) => {
      if (filterStatus !== 'ALL' && b.status !== filterStatus) return false;
      const bTime = new Date(b.bill_date).getTime();
      if (bTime < sTime || bTime > eTime) return false;

      const q = search.toLowerCase().trim();
      if (!q) return true;

      const inInvoice = b.invoice_number.toLowerCase().includes(q);
      const inPhone = Boolean(b.customer_phone && b.customer_phone.includes(q));
      const inName = Boolean(b.customer_name && b.customer_name.toLowerCase().includes(q));
      const inItems = Boolean(b.items?.some((it) => it.product_name.toLowerCase().includes(q)));

      return inInvoice || inPhone || inName || inItems;
    });
  }, [bills, filterStatus, dateFilter, search]);

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    const q = customerSearch.toLowerCase().trim();
    if (!q) return customerList;
    return customerList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q))
    );
  }, [customerList, customerSearch]);

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingBill) return;
    if (!cancelReason.trim()) return setCancelMsg('Reason is required');
    if (!cancelConfirmed) return setCancelMsg('Please confirm before cancelling this bill');

    setIsCancelling(true);
    const res = await cancelBill(cancellingBill.id, cancelReason);
    setIsCancelling(false);

    if (res.success) {
      setCancellingBill(null);
      setCancelReason('');
      setCancelConfirmed(false);
      setActionSuccessMsg('Bill cancelled and inventory restored successfully.');
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } else {
      setCancelMsg(res.message || 'Failed to cancel bill');
    }
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!deletingCustomer) return;
    setIsDeletingCustomer(true);

    const res = await deleteCustomer(deletingCustomer.phone, deletingCustomer.name);
    setIsDeletingCustomer(false);

    if (res.success) {
      setDeletingCustomer(null);
      await loadCustomers();
      setActionSuccessMsg('Customer record removed safely.');
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } else {
      alert(res.message || 'Failed to delete customer');
    }
  };

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Success Notification */}
      {actionSuccessMsg && (
        <div
          role="status"
          className="p-4 bg-emerald-50 border-2 border-emerald-400 text-emerald-950 rounded-xl flex items-center justify-between gap-2 text-base font-bold"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccessMsg(null)}
            aria-label="Close message"
            className="min-w-[48px] min-h-[48px] flex items-center justify-center text-emerald-800 hover:bg-emerald-100 rounded-xl shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Compact Header & Switcher */}
      <div className="bg-white px-3 py-2.5 rounded-2xl border-2 border-slate-200 shadow-sm flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-1.5 shrink-0">
          <ReceiptText className="w-5 h-5 text-amber-600 shrink-0" />
          <span>History</span>
        </h2>

        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setActiveView('bills')}
            className={`min-h-[44px] px-3 rounded-lg text-sm sm:text-base font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeView === 'bills'
                ? 'bg-slate-900 text-amber-300 shadow-sm'
                : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ReceiptText className="w-4 h-4 shrink-0" />
            <span>Bills</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('customers')}
            className={`min-h-[44px] px-3 rounded-lg text-sm sm:text-base font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeView === 'customers'
                ? 'bg-slate-900 text-amber-300 shadow-sm'
                : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Customers</span>
          </button>
        </div>
      </div>

      {/* ================= BILLS VIEW ================= */}
      {activeView === 'bills' && (
        <>
          {/* Search & Filters */}
          <div className="bg-white p-3 rounded-2xl border-2 border-slate-200 shadow-sm space-y-2.5">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bill, phone, name, or item..."
                aria-label="Search bills"
                className="w-full min-h-[48px] pl-11 pr-11 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 placeholder:text-slate-500 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <div className="grid grid-cols-3 sm:flex gap-1.5">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'COMPLETED', label: 'Paid' },
                { id: 'CANCELLED', label: 'Cancelled' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilterStatus(st.id)}
                  className={`min-h-[44px] px-3 rounded-xl text-sm sm:text-base font-bold transition ${
                    filterStatus === st.id
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Date Filter (Wraps cleanly — all visible with no cutoff) */}
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200">
              {[
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: 'week', label: '7 Days' },
                { id: 'month', label: 'Month' },
                { id: 'all', label: 'All' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDateFilter(tab.id as 'today' | 'yesterday' | 'week' | 'month' | 'all')}
                  className={`min-h-[44px] px-3 rounded-xl text-sm sm:text-base font-bold transition whitespace-nowrap ${
                    dateFilter === tab.id
                      ? 'bg-slate-900 text-amber-300'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* MOBILE: Card List (View & Cancel only) */}
          <div className="md:hidden space-y-3">
            {filteredBills.map((bill) => {
              const isCard = bill.payment_method === 'UPI' && bill.notes?.includes('[Payment Method: CARD]');
              const paymentLabel = isCard ? 'CARD' : bill.payment_method;
              const itemsCount = bill.items?.reduce((s, it) => s + it.quantity, 0) || 0;
              const itemsSummary = (bill.items || []).map((i) => `${i.product_name} (${i.quantity})`).join(', ');

              return (
                <div
                  key={bill.id}
                  className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onSelectBill(bill)}
                        className="font-mono font-extrabold text-base text-slate-900 underline decoration-amber-400 decoration-2 break-all text-left"
                      >
                        {bill.invoice_number}
                      </button>
                      <div className="text-base text-slate-600 mt-0.5">
                        {formatKolkataDateTime(bill.bill_date)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-xl text-slate-900">
                        {formatCurrency(bill.grand_total, false)}
                      </div>
                      <span
                        className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-sm font-bold ${
                          bill.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {bill.status}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 text-base border-t border-slate-200 pt-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 break-words">
                        {bill.customer_name || 'Walk-in'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg font-mono font-extrabold text-sm border ${
                          paymentLabel === 'CASH'
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : paymentLabel === 'CARD'
                            ? 'bg-purple-50 text-purple-900 border-purple-300'
                            : paymentLabel === 'SPLIT'
                            ? 'bg-amber-50 text-amber-950 border-amber-400'
                            : 'bg-blue-50 text-blue-900 border-blue-300'
                        }`}
                      >
                        {paymentLabel}
                      </span>
                    </div>
                    {bill.customer_phone && (
                      <div className="font-mono text-slate-700">+91 {bill.customer_phone}</div>
                    )}
                    <div className="text-slate-700 break-words">
                      <span className="font-bold text-slate-900">{itemsCount} pcs</span>
                      {itemsSummary ? ` — ${itemsSummary}` : ''}
                    </div>
                  </div>

                  <div className={`grid gap-2 pt-2 border-t border-slate-200 ${bill.status === 'COMPLETED' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <button
                      type="button"
                      onClick={() => onSelectBill(bill)}
                      className="min-h-[48px] px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 rounded-xl text-base font-bold flex items-center justify-center gap-2"
                    >
                      <Eye className="w-5 h-5 shrink-0" />
                      <span>View</span>
                    </button>

                    {bill.status === 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancellingBill(bill);
                          setCancelReason('');
                          setCancelConfirmed(false);
                          setCancelMsg(null);
                        }}
                        className="min-h-[48px] px-3 bg-amber-100 hover:bg-amber-200 border border-amber-400 text-slate-950 rounded-xl text-base font-bold flex items-center justify-center gap-2"
                      >
                        <RotateCcw className="w-5 h-5 shrink-0" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredBills.length === 0 && (
              <div className="bg-white rounded-2xl border-2 border-slate-200 py-12 px-4 text-center text-slate-600 text-base font-bold">
                No bills found.
              </div>
            )}
          </div>

          {/* LAPTOP: Clean Table (View & Cancel only) */}
          <div className="hidden md:block bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
                  <tr>
                    <th className="py-3.5 px-4">Invoice</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Items</th>
                    <th className="py-3.5 px-4 text-center">Payment</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredBills.map((bill) => {
                    const isCard = bill.payment_method === 'UPI' && bill.notes?.includes('[Payment Method: CARD]');
                    const paymentLabel = isCard ? 'CARD' : bill.payment_method;
                    const itemsCount = bill.items?.reduce((s, it) => s + it.quantity, 0) || 0;
                    const itemsSummary = (bill.items || []).map((i) => `${i.product_name} (${i.quantity})`).join(', ');

                    return (
                      <tr key={bill.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          <button
                            type="button"
                            onClick={() => onSelectBill(bill)}
                            className="text-amber-800 hover:underline font-extrabold"
                          >
                            {bill.invoice_number}
                          </button>
                        </td>

                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap text-sm">
                          {formatKolkataDateTime(bill.bill_date)}
                        </td>

                        <td className="py-3 px-4 text-slate-900">
                          <div className="font-bold">{bill.customer_name}</div>
                          {bill.customer_phone && (
                            <div className="text-sm text-slate-600 font-mono">+91 {bill.customer_phone}</div>
                          )}
                        </td>

                        <td className="py-3 px-4 text-slate-700 max-w-xs truncate" title={itemsSummary}>
                          <span className="font-bold text-slate-900">{itemsCount} pcs</span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-lg font-mono font-bold text-sm border ${
                              paymentLabel === 'CASH'
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                : paymentLabel === 'CARD'
                                ? 'bg-purple-50 text-purple-900 border-purple-300'
                                : paymentLabel === 'SPLIT'
                                ? 'bg-amber-50 text-amber-950 border-amber-400'
                                : 'bg-blue-50 text-blue-900 border-blue-300'
                            }`}
                          >
                            {paymentLabel}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                          {formatCurrency(bill.grand_total, false)}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-sm font-bold ${
                              bill.status === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            {bill.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectBill(bill)}
                              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl font-bold text-sm transition"
                            >
                              <Eye className="w-4 h-4" />
                              <span>View</span>
                            </button>
                            {bill.status === 'COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCancellingBill(bill);
                                  setCancelReason('');
                                  setCancelConfirmed(false);
                                  setCancelMsg(null);
                                }}
                                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-400 rounded-xl font-bold text-sm transition"
                              >
                                <RotateCcw className="w-4 h-4" />
                                <span>Cancel</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredBills.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-600 font-bold">
                        No bills found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= CUSTOMERS VIEW ================= */}
      {activeView === 'customers' && (
        <div className="space-y-3">
          <div className="bg-white p-3 sm:p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customer or phone..."
                aria-label="Search customers"
                className="w-full min-h-[52px] pl-11 pr-12 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 placeholder:text-slate-500 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
              />
              {customerSearch && (
                <button
                  type="button"
                  onClick={() => setCustomerSearch('')}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="text-base font-extrabold text-slate-900 whitespace-nowrap">
              {filteredCustomers.length}
            </div>
          </div>

          {/* MOBILE: Customer Cards */}
          <div className="md:hidden space-y-3">
            {filteredCustomers.map((cust, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-lg text-slate-900 break-words">{cust.name}</div>
                    <div className="font-mono text-base text-slate-700 mt-0.5">
                      {cust.phone ? `+91 ${cust.phone}` : 'No phone'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-extrabold text-xl text-slate-900">
                      {formatCurrency(cust.total_spent, false)}
                    </div>
                    <div className="text-sm font-bold text-slate-600">{cust.total_bills} bills</div>
                  </div>
                </div>
                <div className="text-sm text-slate-600">
                  Last visit: {formatKolkataDateTime(cust.last_visit)}
                </div>
                <button
                  type="button"
                  onClick={() => setDeletingCustomer(cust)}
                  className="w-full min-h-[48px] bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 rounded-xl font-bold text-base flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Delete</span>
                </button>
              </div>
            ))}

            {filteredCustomers.length === 0 && (
              <div className="bg-white rounded-2xl border-2 border-slate-200 py-12 text-center text-slate-600 text-base font-bold">
                No customers yet.
              </div>
            )}
          </div>

          {/* LAPTOP: Customer Table */}
          <div className="hidden md:block bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
                  <tr>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4 text-center">Bills</th>
                    <th className="py-3.5 px-4 text-right">Total Spent</th>
                    <th className="py-3.5 px-4">Last Visit</th>
                    <th className="py-3.5 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredCustomers.map((cust, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-bold text-slate-900">{cust.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {cust.phone ? `+91 ${cust.phone}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900">
                        {cust.total_bills}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                        {formatCurrency(cust.total_spent, false)}
                      </td>
                      <td className="py-3 px-4 text-slate-700 text-sm whitespace-nowrap">
                        {formatKolkataDateTime(cust.last_visit)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDeletingCustomer(cust)}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition"
                          title="Delete Customer"
                          aria-label="Delete Customer"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-600 font-bold">
                        No customers yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= DELETE CUSTOMER MODAL ================= */}
      {deletingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-lg text-rose-400">Delete Customer</h3>
                <p className="text-base text-slate-200 truncate">{deletingCustomer.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeletingCustomer(null)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800 shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-base">
              <p className="text-slate-900 font-semibold leading-snug">
                Remove <span className="font-extrabold">{deletingCustomer.name}</span>
                {deletingCustomer.phone ? ` (+91 ${deletingCustomer.phone})` : ''}?
              </p>

              <div className="bg-amber-50 border-2 border-amber-300 text-amber-950 p-3 rounded-xl leading-snug">
                Sales totals stay safe.
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingCustomer(null)}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold text-base"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingCustomer}
                  onClick={handleConfirmDeleteCustomer}
                  className="min-h-[52px] px-4 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-base disabled:opacity-50"
                >
                  {isDeletingCustomer ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= CANCEL BILL CONFIRMATION MODAL ================= */}
      {cancellingBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-lg text-amber-300">Cancel Bill</h3>
                <p className="text-base text-slate-200 font-mono truncate">{cancellingBill.invoice_number}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCancellingBill(null);
                  setCancelConfirmed(false);
                }}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800 shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleConfirmCancel} className="p-4 space-y-4 text-base">
              {cancelMsg && (
                <div className="p-3 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{cancelMsg}</span>
                </div>
              )}

              <p className="text-slate-900 font-semibold leading-snug">
                Are you sure you want to cancel bill <span className="font-mono font-extrabold">{cancellingBill.invoice_number}</span> ({formatCurrency(cancellingBill.grand_total, false)})? Stock will be restored.
              </p>

              <div>
                <label className="font-bold text-slate-900 block mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Enter reason"
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-3 p-3 bg-amber-50 border-2 border-amber-300 rounded-xl cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={cancelConfirmed}
                  onChange={(e) => {
                    setCancelConfirmed(e.target.checked);
                    if (e.target.checked) setCancelMsg(null);
                  }}
                  className="w-5 h-5 accent-slate-900 shrink-0"
                />
                <span className="font-bold text-slate-900">Yes, cancel this bill</span>
              </label>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCancellingBill(null);
                    setCancelConfirmed(false);
                  }}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold text-base"
                >
                  Keep Bill
                </button>
                <button
                  type="submit"
                  disabled={isCancelling || !cancelConfirmed}
                  className="min-h-[52px] px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base disabled:opacity-50"
                >
                  {isCancelling ? 'Saving...' : 'Confirm Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
