import React, { useMemo, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { 
  ShoppingBag, Smartphone, CreditCard, 
  Shirt, Boxes, AlertTriangle, ArrowRight, Plus, 
  Receipt, Share2, Eye, Trash2, CheckCircle2, X, AlertCircle, Copy
} from 'lucide-react';
import { formatCurrency, formatKolkataDateTime } from '../../lib/formatters';
import { openWhatsAppDirect } from '../../lib/whatsapp';
import { MANUAL_MANAGEMENT_SQL } from '../../lib/migrationSql';
import { Bill } from '../../types';

interface DashboardScreenProps {
  onNavigate: (tab: string) => void;
  onSelectBill: (bill: Bill) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigate, onSelectBill }) => {
  const { 
    dashboardMetrics, dateRange, setDateRange, 
    bills, settings, deleteBill, clearAllBillsAndSales 
  } = useStore();

  const [deletingBill, setDeletingBill] = useState<Bill | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Clear All Bills Modal (Client Sale Handover)
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  const handleConfirmClearAll = async () => {
    setIsClearingAll(true);
    const res = await clearAllBillsAndSales();
    setIsClearingAll(false);
    setIsClearAllModalOpen(false);
    if (res.success) {
      setSuccessMsg('All bills, sales history, and payments have been completely cleared for your client.');
      setTimeout(() => setSuccessMsg(null), 5000);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBill) return;
    setIsDeleting(true);
    setDeleteError(null);

    const res = await deleteBill(deletingBill.id);
    setIsDeleting(false);

    if (res.success) {
      const inv = deletingBill.invoice_number;
      setDeletingBill(null);
      setSuccessMsg(`Bill ${inv} deleted and stock restored.`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } else {
      setDeleteError(res.message || 'Failed to delete bill');
    }
  };

  const m = dashboardMetrics || {
    total_sales: 0,
    total_bills: 0,
    gross_profit: 0,
    total_cogs: 0,
    total_expenses: 0,
    net_profit: 0,
    gross_margin_percentage: 0,
    net_margin_percentage: 0,
    total_products: 0,
    total_available_stock: 0,
    total_stock_value: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    today_cash: 0,
    today_gpay: 0,
    today_card: 0,
  };

  // Recent 5 bills
  const recentBills = useMemo(() => bills.slice(0, 5), [bills]);

  return (
    <div className="space-y-2.5 pb-20 md:pb-8">
      {/* Success Notification Banner */}
      {successMsg && (
        <div
          role="status"
          className="p-3.5 bg-emerald-50 border-2 border-emerald-400 text-emerald-950 rounded-xl flex items-center justify-between gap-2 text-base font-bold"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            className="min-w-[48px] min-h-[48px] flex items-center justify-center text-emerald-800 hover:bg-emerald-100 rounded-xl shrink-0"
            aria-label="Close message"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Date Filter */}
      <div className="bg-white p-1 rounded-2xl border-2 border-slate-200 shadow-sm">
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: '7 Days' },
            { id: 'month', label: 'Month' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDateRange(tab.id as 'today' | 'yesterday' | 'week' | 'month')}
              className={`min-h-[48px] px-1 sm:px-3 rounded-xl text-[13px] sm:text-base font-bold whitespace-nowrap transition-colors ${
                dateRange === tab.id
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* BIG NEW BILL BUTTON */}
      <button
        type="button"
        onClick={() => onNavigate('billing')}
        className="w-full min-h-[56px] px-5 py-3 bg-amber-400 hover:bg-amber-500 active:scale-[0.99] text-slate-950 rounded-2xl font-extrabold text-xl shadow-md border-2 border-amber-500 transition flex items-center justify-between"
      >
        <span className="flex items-center gap-2.5">
          <ShoppingBag className="w-6 h-6 shrink-0" />
          <span>New Bill</span>
        </span>
        <ArrowRight className="w-6 h-6 shrink-0" />
      </button>

      {/* PRIMARY STATS: Today's Sales + Compact Cash & UPI + Low Stock */}
      <div className="space-y-2">
        {/* 1. Today's Sales */}
        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-sm border-2 border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-200">
              <ShoppingBag className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="text-base font-bold leading-tight">Today's Sales</span>
            </div>
            <div className="text-sm text-slate-300 font-medium leading-tight mt-0.5">
              {m.total_bills} {m.total_bills === 1 ? 'bill' : 'bills'}
            </div>
          </div>
          <div className="text-3xl font-extrabold text-amber-300 text-right shrink-0 leading-none">
            {formatCurrency(m.total_sales, false)}
          </div>
        </div>

        {/* 2 & 3. Cash and UPI side by side in two compact cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white px-3.5 py-2.5 rounded-2xl border-2 border-slate-200 shadow-sm min-w-0">
            <div className="flex items-center justify-between text-slate-700 gap-1">
              <span className="text-base font-bold leading-tight">Cash</span>
              <span className="text-lg shrink-0" aria-hidden="true">💵</span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5 truncate leading-tight">
              {formatCurrency(m.today_cash || 0, false)}
            </div>
          </div>

          <div className="bg-white px-3.5 py-2.5 rounded-2xl border-2 border-slate-200 shadow-sm min-w-0">
            <div className="flex items-center justify-between text-slate-700 gap-1">
              <span className="text-base font-bold leading-tight">UPI</span>
              <Smartphone className="w-5 h-5 text-blue-700 shrink-0" />
            </div>
            <div className="text-2xl font-extrabold text-blue-800 mt-0.5 truncate leading-tight">
              {formatCurrency(m.today_gpay || 0, false)}
            </div>
          </div>
        </div>

        {/* 4. Low Stock (slim single row when 0, alert row when > 0) */}
        {m.low_stock_count === 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="w-full min-h-[48px] px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl shadow-sm transition flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2 text-base font-bold text-slate-800">
              <AlertTriangle className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Low Stock</span>
            </span>
            <span className="flex items-center gap-1.5 text-base font-extrabold text-emerald-700">
              <span>0</span>
              <ArrowRight className="w-5 h-5 text-slate-500" />
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="w-full text-left bg-amber-50 hover:bg-amber-100 px-4 py-2.5 rounded-2xl border-2 border-amber-400 shadow-sm transition flex items-center justify-between gap-3 min-h-[56px]"
          >
            <div className="flex items-center gap-2 text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
              <span className="text-base font-bold">Low Stock</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xl font-extrabold text-amber-950">
                {m.low_stock_count}
              </span>
              <ArrowRight className="w-5 h-5 text-amber-900" />
            </div>
          </button>
        )}
      </div>

      {/* QUICK LINKS: Add Product & Manage Stock side by side, Sales Report full width below */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="min-h-[48px] px-2.5 py-2.5 bg-white hover:bg-slate-50 border-2 border-slate-300 rounded-xl font-bold text-sm sm:text-base text-slate-900 shadow-sm transition flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Add Product</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="min-h-[48px] px-2.5 py-2.5 bg-white hover:bg-slate-50 border-2 border-slate-300 rounded-xl font-bold text-sm sm:text-base text-slate-900 shadow-sm transition flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Boxes className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Manage Stock</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('model-sales')}
          className="w-full min-h-[48px] px-4 py-2.5 bg-white hover:bg-slate-50 border-2 border-slate-300 rounded-xl font-bold text-base text-slate-900 shadow-sm transition flex items-center justify-center gap-2"
        >
          <Shirt className="w-5 h-5 text-amber-600 shrink-0" />
          <span>Sales Report</span>
        </button>
      </div>

      {/* OTHER STATS: Card (only when > 0) and compact Total Stock (Products card removed) */}
      <div className="space-y-2">
        {(m.today_card || 0) > 0 && (
          <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-2 min-h-[48px]">
            <span className="flex items-center gap-2 text-base font-bold text-slate-800">
              <CreditCard className="w-5 h-5 text-purple-700 shrink-0" />
              <span>Card (Old Bills)</span>
            </span>
            <span className="text-xl font-extrabold text-purple-800">
              {formatCurrency(m.today_card || 0, false)}
            </span>
          </div>
        )}

        <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-2 min-h-[48px]">
          <span className="flex items-center gap-2 text-base font-bold text-slate-800">
            <Boxes className="w-5 h-5 text-slate-700 shrink-0" />
            <span>Total Stock</span>
          </span>
          <div className="text-right leading-tight">
            <div className="text-base font-extrabold text-slate-900">
              {m.total_available_stock} <span className="font-semibold text-slate-600">units</span>
            </div>
            <div className="text-xs text-slate-600 font-semibold">
              Value: {formatCurrency(m.total_stock_value, false)}
            </div>
          </div>
        </div>
      </div>

      {/* RECENT BILLS SECTION */}
      <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
        <div className="px-3.5 py-2 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Receipt className="w-5 h-5 text-amber-600 shrink-0" />
            <h3 className="font-extrabold text-base text-slate-900 truncate">Recent Bills</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('bills')}
            className="min-h-[48px] text-sm sm:text-base font-bold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-3.5 rounded-xl flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
          >
            <span>All Bills</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="divide-y-2 divide-slate-100">
          {recentBills.map((b) => (
            <div
              key={b.id}
              className="p-4 space-y-3 hover:bg-slate-50 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-base text-slate-900 break-all">
                      {b.invoice_number}
                    </span>
                    <span className="text-sm bg-slate-900 text-amber-300 px-2.5 py-0.5 rounded-lg font-bold">
                      {b.payment_method === 'UPI' && b.notes?.includes('[Payment Method: CARD]')
                        ? 'CARD'
                        : b.payment_method}
                    </span>
                  </div>
                  <div className="text-base text-slate-600 mt-1">
                    {formatKolkataDateTime(b.bill_date)}
                  </div>
                  <div className="text-base text-slate-800 font-medium">
                    {b.customer_name || 'Walk-in'} • {b.items?.length || 0} items
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-extrabold text-xl text-slate-900">
                    {formatCurrency(b.grand_total, false)}
                  </div>
                  <div className="text-base text-emerald-700 font-bold">Paid</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSelectBill(b)}
                  className="flex-1 min-h-[48px] px-3 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl text-base font-bold flex items-center justify-center gap-2 transition"
                >
                  <Eye className="w-5 h-5 shrink-0" />
                  <span>View</span>
                </button>
                {b.customer_phone && (
                  <button
                    type="button"
                    onClick={() => openWhatsAppDirect(b.customer_phone || '', b, settings)}
                    className="flex-1 min-h-[48px] px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-base font-bold flex items-center justify-center gap-2 transition"
                  >
                    <Share2 className="w-5 h-5 shrink-0" />
                    <span>WhatsApp</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDeletingBill(b);
                    setDeleteError(null);
                  }}
                  className="min-h-[48px] px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-xl text-base font-bold flex items-center justify-center gap-2 transition"
                  aria-label="Delete bill"
                >
                  <Trash2 className="w-5 h-5 shrink-0" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}

          {recentBills.length === 0 && (
            <div className="py-4 px-4 text-center text-slate-600 text-base font-medium">
              No bills yet.
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deletingBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-rose-600 text-white p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-6 h-6 text-rose-100 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-extrabold text-lg leading-tight">Delete Bill</h3>
                  <p className="text-base text-rose-100 font-mono truncate">{deletingBill.invoice_number}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeletingBill(null)}
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-white hover:bg-rose-700 rounded-xl transition shrink-0"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-base">
              {deleteError && (
                <div className="p-3 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-xl space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                    <span className="font-bold leading-snug">{deleteError}</span>
                  </div>
                  {(deleteError.toLowerCase().includes('sql') || deleteError.toLowerCase().includes('policy') || deleteError.toLowerCase().includes('database')) && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(MANUAL_MANAGEMENT_SQL);
                        alert('SQL Migration copied to clipboard! Open your Supabase Dashboard -> SQL Editor, paste and click Run.');
                      }}
                      className="w-full min-h-[48px] px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <Copy className="w-5 h-5" />
                      <span>Copy SQL Fix</span>
                    </button>
                  )}
                </div>
              )}

              <p className="text-slate-900 font-semibold leading-snug">
                Delete bill <span className="font-mono font-extrabold">{deletingBill.invoice_number}</span> and restore stock?
              </p>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-300 space-y-1.5 text-base">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Customer:</span>
                  <span className="font-bold text-slate-900 text-right">{deletingBill.customer_name || 'Walk-in'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Amount:</span>
                  <span className="font-extrabold text-slate-900">{formatCurrency(deletingBill.grand_total, false)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Payment:</span>
                  <span className="font-bold text-slate-900">{deletingBill.payment_method}</span>
                </div>
              </div>

              {deletingBill.items && deletingBill.items.length > 0 && (
                <div className="border-2 border-emerald-300 bg-emerald-50 p-3.5 rounded-xl space-y-2">
                  <div className="font-bold text-emerald-950 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                    <span>Stock restored:</span>
                  </div>
                  <ul className="space-y-1 pl-5 list-disc text-emerald-950 text-base">
                    {deletingBill.items.map((it, i) => (
                      <li key={i}>
                        <span className="font-bold">{it.product_name}</span>: +{it.quantity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeletingBill(null)}
                  className="min-h-[52px] px-4 text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-base"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="min-h-[52px] px-4 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5 shrink-0" />
                  <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Bills Confirmation Modal */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-rose-600 text-white p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Trash2 className="w-6 h-6 text-white shrink-0" />
                <h3 className="font-extrabold text-lg">Clear All Bills</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsClearAllModalOpen(false)}
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-white hover:bg-rose-700 rounded-xl transition shrink-0"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-base">
              <p className="text-slate-900 font-bold leading-snug">
                Delete all bills and sales history permanently?
              </p>

              <div className="bg-rose-50 border-2 border-rose-200 text-rose-950 p-3.5 rounded-xl space-y-1">
                <ul className="list-disc pl-5 space-y-1">
                  <li>Sales reset to ₹0</li>
                  <li>Cash, UPI, and Card reset to ₹0</li>
                  <li>All past bills removed</li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsClearAllModalOpen(false)}
                  className="min-h-[52px] px-4 text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-base"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isClearingAll}
                  onClick={handleConfirmClearAll}
                  className="min-h-[52px] px-4 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5 shrink-0" />
                  <span>{isClearingAll ? 'Clearing...' : 'Clear All'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
