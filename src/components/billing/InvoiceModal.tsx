import React, { useState, useEffect } from 'react';
import { Bill, StoreSettings } from '../../types';
import { useStore } from '../../context/StoreContext';
import {
  X, Printer, CheckCircle2, MessageCircle,
  Share2, ArrowRight, Smartphone, Trash2
} from 'lucide-react';
import { formatCurrency, formatKolkataDateTime } from '../../lib/formatters';
import {
  openWhatsAppDirect,
  sanitizeIndianPhoneNumber,
  formatExchangePolicyText,
} from '../../lib/whatsapp';

interface InvoiceModalProps {
  bill: Bill | null;
  settings: StoreSettings;
  onClose: () => void;
  onNewBill: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  bill,
  settings,
  onClose,
  onNewBill,
}) => {
  if (!bill) return null;

  const { deleteBill } = useStore();
  const [phoneInput, setPhoneInput] = useState<string>(bill.customer_phone || '');
  const [whatsappSent, setWhatsappSent] = useState<boolean>(false);
  const [showDeleteBox, setShowDeleteBox] = useState<boolean>(false);
  const [deletePasscode, setDeletePasscode] = useState<string>('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Keep WhatsApp input prefilled if checkout included a number or bill changes
  useEffect(() => {
    setPhoneInput(bill.customer_phone || '');
    setWhatsappSent(false);
    setShowDeleteBox(false);
    setDeletePasscode('');
    setDeleteError(null);
  }, [bill.id, bill.customer_phone]);

  const handleConfirmDelete = async () => {
    const expectedPasscode = settings.enrollment_passcode || 'VCS786';
    if (deletePasscode.trim() !== expectedPasscode) {
      setDeleteError('Wrong shop passcode');
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    const res = await deleteBill(bill.id);
    setIsDeleting(false);
    if (res.success) {
      onClose();
    } else {
      setDeleteError(res.message || 'Failed to delete bill');
    }
  };

  // Instant 1-click WhatsApp open
  const handleWhatsAppShare = () => {
    const cleaned = sanitizeIndianPhoneNumber(phoneInput);
    openWhatsAppDirect(cleaned, bill, settings);
    setWhatsappSent(true);
  };

  // Direct Browser Print
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col max-h-[92vh] border-2 border-slate-200">
        {/* Modal Top Banner */}
        <div className="bg-slate-900 text-white p-4 text-center relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-2 top-2 min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="w-12 h-12 bg-amber-400 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-7 h-7 text-slate-950" />
          </div>
          <h2 className="text-xl font-extrabold text-amber-300">Bill Done</h2>
          <p className="text-slate-200 text-base font-mono font-bold mt-0.5">
            {bill.invoice_number}
          </p>
        </div>

        {/* WhatsApp Share */}
        <div className="p-4 bg-emerald-50 border-b-2 border-emerald-200 shrink-0 space-y-2">
          <label
            htmlFor="invoice-whatsapp"
            className="text-base font-bold text-emerald-950 flex items-center gap-2"
          >
            <MessageCircle className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>WhatsApp Number</span>
          </label>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Smartphone className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700" />
              <input
                id="invoice-whatsapp"
                type="tel"
                maxLength={10}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit number"
                className="w-full min-h-[48px] pl-10 pr-3 bg-white border-2 border-emerald-400 rounded-xl text-base font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="min-h-[48px] px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base rounded-xl shadow-sm flex items-center justify-center gap-2 transition active:scale-95 shrink-0"
            >
              <Share2 className="w-5 h-5" />
              <span>{whatsappSent ? 'Resend' : 'Send WhatsApp'}</span>
            </button>
          </div>
        </div>

        {/* Receipt Preview (Printable) */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-100 printable-invoice text-slate-900 text-sm font-mono">
          <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-sm">
            {/* Store Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-400">
              <img
                src="/logo.jpg"
                alt={settings.store_name || 'Shop Logo'}
                className="w-16 h-16 object-contain mx-auto mb-1.5"
              />
              <h3 className="font-extrabold text-base text-slate-900 font-sans tracking-tight">
                {settings.store_name || 'VINTAGE CLOTHING STORE'}
              </h3>
              {settings.tagline && (
                <p className="text-xs text-slate-600 mt-0.5">{settings.tagline}</p>
              )}
              {settings.phone && (
                <p className="text-xs text-slate-700">{settings.phone}</p>
              )}
              {settings.address && (
                <p className="text-xs text-slate-700">{settings.address}</p>
              )}
            </div>

            {/* Bill Meta */}
            <div className="py-2.5 border-b border-dashed border-slate-400 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Invoice:</span>
                <span className="font-bold text-slate-900">{bill.invoice_number}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Date:</span>
                <span className="text-right">{formatKolkataDateTime(bill.bill_date || bill.created_at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Customer:</span>
                <span className="font-bold text-right">{bill.customer_name || 'Walk-in'}</span>
              </div>
              {bill.customer_phone && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Phone:</span>
                  <span>+91 {bill.customer_phone}</span>
                </div>
              )}
              {bill.device_name && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Device:</span>
                  <span>{bill.device_name}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-2.5 border-b border-dashed border-slate-400">
              <div className="flex justify-between font-bold text-xs text-slate-600 mb-1.5">
                <span>ITEM</span>
                <span>QTY × RATE</span>
                <span>TOTAL</span>
              </div>

              <div className="space-y-2">
                {(bill.items || []).map((item, idx) => (
                  <div key={idx} className="flex justify-between items-baseline gap-2 text-xs">
                    <div className="max-w-[140px] truncate">
                      <span className="font-bold text-slate-900">{item.product_name}</span>
                      <div className="text-[11px] text-slate-500 font-sans">{item.sku}</div>
                    </div>
                    <div className="text-slate-700 shrink-0">
                      {item.quantity} × {formatCurrency(item.unit_selling_price, false)}
                    </div>
                    <div className="font-bold text-slate-900 text-right shrink-0">
                      {formatCurrency(item.line_total, false)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="py-2.5 border-b border-dashed border-slate-400 space-y-1 text-xs">
              <div className="flex justify-between text-slate-700">
                <span>Subtotal</span>
                <span>{formatCurrency(bill.subtotal, false)}</span>
              </div>
              {bill.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Discount</span>
                  <span>-{formatCurrency(bill.discount_amount, false)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1.5 border-t border-slate-300">
                <span>TOTAL</span>
                <span>{formatCurrency(bill.grand_total, false)}</span>
              </div>
              <div className="flex justify-between text-slate-700 pt-1">
                <span>
                  Paid (
                  {bill.payment_method === 'UPI' && bill.notes?.includes('[Payment Method: CARD]')
                    ? 'CARD'
                    : bill.payment_method}
                  )
                </span>
                <span>{formatCurrency(bill.amount_paid, false)}</span>
              </div>
              {bill.balance_due > 0 && (
                <div className="flex justify-between text-rose-700 font-bold">
                  <span>Balance Due</span>
                  <span>{formatCurrency(bill.balance_due, false)}</span>
                </div>
              )}
            </div>

            {/* Footer Message */}
            <div className="pt-3 text-center text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">Thank you for shopping with us!</p>
              <p className="font-semibold">{formatExchangePolicyText()}</p>
              {settings.upi_id && (
                <p className="text-[11px] text-slate-500">UPI: {settings.upi_id}</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="p-3 bg-white border-t-2 border-slate-200 space-y-2.5 shrink-0 no-print">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[52px] px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 rounded-xl text-base font-bold flex items-center justify-center gap-2 transition"
            >
              <Printer className="w-5 h-5 shrink-0" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onNewBill();
              }}
              className="min-h-[52px] px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl text-base font-extrabold flex items-center justify-center gap-2 transition shadow-sm"
            >
              <span>New Bill</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          </div>

          {!showDeleteBox ? (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteBox(true);
                  setDeleteError(null);
                  setDeletePasscode('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete bill</span>
              </button>
            </div>
          ) : (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl space-y-2">
              <div className="text-sm font-bold text-rose-950">
                Enter shop passcode to delete this bill
              </div>
              {deleteError && (
                <div className="text-sm font-bold text-rose-700">{deleteError}</div>
              )}
              <input
                type="password"
                value={deletePasscode}
                onChange={(e) => setDeletePasscode(e.target.value)}
                placeholder="Shop passcode"
                className="w-full min-h-[44px] px-3 bg-white border border-rose-300 rounded-lg text-base font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteBox(false);
                    setDeleteError(null);
                    setDeletePasscode('');
                  }}
                  className="min-h-[44px] px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 rounded-lg text-sm font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting || !deletePasscode.trim()}
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-extrabold disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
