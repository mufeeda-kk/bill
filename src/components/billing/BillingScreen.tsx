import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { 
  Search, X, Plus, Minus, Trash2, ArrowRight, 
  Tag, AlertCircle, Shirt 
} from 'lucide-react';
import { formatCurrency } from '../../lib/formatters';

interface BillingScreenProps {
  onBillSuccess: () => void;
}

export const BillingScreen: React.FC<BillingScreenProps> = ({ onBillSuccess }) => {
  const {
    products, categories, selectedCategory, setSelectedCategory,
    searchQuery, setSearchQuery, cart, addToCart, updateCartQty,
    removeFromCart, cartDiscount, setCartDiscount, customerPhone,
    setCustomerPhone, customerName, setCustomerName,
    setPaymentMethod, clearCart,
    subtotal, grandTotal, checkoutBill,
    isMobileCartOpen, setIsMobileCartOpen
  } = useStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDiscountInput, setShowDiscountInput] = useState(false);

  // Selected UI payment type: 'CASH' | 'UPI' | 'CARD' | 'SPLIT'
  const [uiPaymentMethod, setUiPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD' | 'SPLIT'>('CASH');

  // Split payment state
  const [splitCash, setSplitCash] = useState<string>('');
  const [splitGPay, setSplitGPay] = useState<string>('');
  const [splitCard, setSplitCard] = useState<string>('');

  // Synchronize payment method with StoreContext
  useEffect(() => {
    if (uiPaymentMethod === 'CASH') {
      setPaymentMethod('CASH');
    } else if (uiPaymentMethod === 'UPI') {
      setPaymentMethod('UPI');
    } else if (uiPaymentMethod === 'CARD') {
      // Map to UPI/Electronic with CARD notes to strictly respect DB constraint
      setPaymentMethod('UPI');
    } else if (uiPaymentMethod === 'SPLIT') {
      setPaymentMethod('SPLIT');
    }
  }, [uiPaymentMethod, setPaymentMethod]);

  // When switching to Split payment, initialize splitCash with grandTotal
  const handleSelectPaymentMethod = (method: 'CASH' | 'UPI' | 'CARD' | 'SPLIT') => {
    setUiPaymentMethod(method);
    if (method === 'SPLIT') {
      setSplitCash(grandTotal.toString());
      setSplitGPay('0');
      setSplitCard('0');
    }
  };

  // Calculate current total of split fields
  const splitTotal = useMemo(() => {
    const c = parseFloat(splitCash) || 0;
    const g = parseFloat(splitGPay) || 0;
    const cd = parseFloat(splitCard) || 0;
    return c + g + cd;
  }, [splitCash, splitGPay, splitCard]);

  const splitDifference = grandTotal - splitTotal;

  // Filter products by search and active category
  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      if (!prod.is_active) return false;
      const matchesCat = !selectedCategory || prod.category_id === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        prod.name.toLowerCase().includes(q) || 
        prod.sku.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  // Handle Checkout
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setErrorMessage(null);

    // Validation for split payments
    if (uiPaymentMethod === 'SPLIT') {
      if (Math.abs(splitDifference) > 0.5) {
        setErrorMessage(`Split sum (₹${splitTotal}) must exactly equal the bill total (₹${grandTotal})`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      let customNotes: string | undefined;
      if (uiPaymentMethod === 'CARD') {
        customNotes = '[Payment Method: CARD]';
      } else if (uiPaymentMethod === 'SPLIT') {
        const c = parseFloat(splitCash) || 0;
        const g = parseFloat(splitGPay) || 0;
        const cd = parseFloat(splitCard) || 0;
        customNotes = `[Split: Cash ₹${c}, GPay ₹${g}, Card ₹${cd}]`;
      }

      const res = await checkoutBill(customNotes);
      if (res.success) {
        setIsMobileCartOpen(false);
        onBillSuccess();
      } else {
        setErrorMessage(res.message || 'Error creating bill');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full pb-40 lg:pb-8">
      {/* LEFT: Product Selection & Catalog */}
      <div className="flex-1 flex flex-col min-w-0 bg-white rounded-2xl shadow-sm border-2 border-slate-200 overflow-hidden">
        {/* Search Bar */}
        <div className="p-3 sm:p-4 border-b-2 border-slate-100 bg-slate-50">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item or SKU..."
              aria-label="Search item or SKU"
              className="w-full min-h-[52px] pl-11 pr-12 bg-white border-2 border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-500 font-semibold"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Chips */}
        <div className="px-3 sm:px-4 py-2.5 border-b-2 border-slate-100 bg-white flex gap-2 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className={`min-h-[48px] px-4 rounded-xl text-base font-bold whitespace-nowrap transition-colors shrink-0 ${
              selectedCategory === null
                ? 'bg-slate-900 text-amber-300 shadow-sm'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300'
            }`}
          >
            All ({products.filter((p) => p.is_active).length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[48px] px-4 rounded-xl text-base font-bold whitespace-nowrap transition-colors shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Large Product Cards */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredProducts.map((prod) => {
              const inCartItem = cart.find((i) => i.product.id === prod.id);
              const isOutOfStock = prod.available_stock <= 0;
              const isLowStock = prod.available_stock <= prod.low_stock_threshold;

              return (
                <button
                  key={prod.id}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => addToCart(prod)}
                  className={`relative flex flex-col justify-between min-h-[116px] p-4 rounded-2xl border-2 text-left transition active:scale-[0.98] ${
                    isOutOfStock
                      ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      : inCartItem
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40 shadow-sm'
                      : 'bg-white border-slate-300 hover:border-amber-500 hover:bg-amber-50/30 shadow-sm'
                  }`}
                >
                  {/* Cart Quantity Badge */}
                  {inCartItem && (
                    <span className="absolute top-3 right-3 bg-slate-900 text-amber-300 font-extrabold text-base min-w-[32px] h-8 px-2 rounded-full flex items-center justify-center shadow-sm">
                      {inCartItem.quantity}
                    </span>
                  )}

                  <div className={inCartItem ? 'pr-10' : ''}>
                    <span className="text-sm font-bold text-slate-600 block truncate">
                      {prod.category_name || 'Item'}
                    </span>
                    <h3 className="font-extrabold text-lg text-slate-900 leading-snug line-clamp-2 mt-0.5">
                      {prod.name}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-baseline justify-between gap-2">
                    <span className="font-extrabold text-xl text-slate-900">
                      {formatCurrency(prod.current_selling_price, false)}
                    </span>

                    <span
                      className={`text-base font-bold shrink-0 ${
                        isOutOfStock
                          ? 'text-rose-700'
                          : isLowStock
                          ? 'text-amber-800'
                          : 'text-slate-600'
                      }`}
                    >
                      {isOutOfStock ? 'Out of stock' : `${prod.available_stock} left`}
                    </span>
                  </div>
                </button>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full py-12 px-4 text-center">
                <Shirt className="w-12 h-12 mx-auto text-slate-400 mb-3" />
                <h3 className="font-extrabold text-lg text-slate-800">No items found</h3>
                <p className="text-base text-slate-600 mt-1">
                  Add items in Products tab.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Backdrop */}
      {isMobileCartOpen && (
        <div
          className="fixed inset-0 bg-slate-950/75 z-[60] lg:hidden"
          onClick={() => setIsMobileCartOpen(false)}
        />
      )}

      {/* RIGHT (Laptop) / DRAWER (Mobile): Cart & Checkout */}
      <div
        className={`
        fixed inset-x-0 bottom-0 z-[70] lg:static lg:z-0 lg:w-[400px] lg:shrink-0 bg-white rounded-t-3xl lg:rounded-2xl shadow-2xl lg:shadow-sm border-2 border-slate-200 flex flex-col max-h-[92vh] lg:max-h-none overflow-hidden transition-transform duration-300
        ${isMobileCartOpen ? 'translate-y-0' : 'translate-y-full lg:translate-y-0'}
      `}
      >
        {/* Mobile Handle */}
        <div className="w-14 h-1.5 bg-slate-300 rounded-full mx-auto my-2 lg:hidden shrink-0" />

        {/* Cart Header */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h3 className="font-extrabold text-lg text-amber-300 truncate">Bill</h3>
            <span className="bg-amber-400 text-slate-950 font-extrabold text-sm px-2.5 py-0.5 rounded-full shrink-0">
              {cart.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="min-h-[48px] px-3 text-slate-200 hover:text-rose-300 hover:bg-slate-800 rounded-xl text-base font-bold transition"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(false)}
              aria-label="Close bill"
              className="lg:hidden min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white hover:bg-slate-800 rounded-xl"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Cart Items & Customer Info (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border-2 border-rose-300 rounded-xl text-rose-900 text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Customer Details: WhatsApp First, Name Second (Both Optional) */}
          <div className="p-3 bg-slate-50 border-2 border-slate-200 rounded-xl space-y-2.5">
            <div>
              <label
                htmlFor="billing-whatsapp"
                className="block text-base font-bold text-slate-800 mb-1"
              >
                WhatsApp Number <span className="font-normal text-slate-600">(optional)</span>
              </label>
              <input
                id="billing-whatsapp"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit number"
                className="w-full min-h-[48px] px-3 bg-white border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="billing-customer-name"
                className="block text-base font-bold text-slate-800 mb-1"
              >
                Customer Name <span className="font-normal text-slate-600">(optional)</span>
              </label>
              <input
                id="billing-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className="w-full min-h-[48px] px-3 bg-white border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-500"
              />
            </div>
          </div>

          {/* Cart Item Cards */}
          {cart.map((item) => (
            <div
              key={item.product.id}
              className="p-3 rounded-xl border-2 border-slate-200 bg-white space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="font-extrabold text-base text-slate-900 leading-snug">
                    {item.product.name}
                  </h4>
                  <div className="text-base text-slate-600 mt-0.5">
                    {formatCurrency(item.unit_selling_price, false)} × {item.quantity}
                  </div>
                </div>
                <div className="font-extrabold text-lg text-slate-900 shrink-0">
                  {formatCurrency(item.line_total, false)}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-900 active:scale-95"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="font-mono font-extrabold text-lg min-w-[32px] text-center text-slate-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-900 active:scale-95"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.product.id)}
                  aria-label={`Remove ${item.product.name}`}
                  className="min-h-[48px] px-3 rounded-xl text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1.5 font-bold text-base"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}

          {cart.length === 0 && (
            <div className="py-8 text-center text-slate-600">
              <Shirt className="w-10 h-10 mx-auto text-slate-400 mb-2" />
              <p className="text-base font-bold">Bill is empty</p>
              <p className="text-base text-slate-500 mt-0.5">Tap an item to add</p>
            </div>
          )}

          {/* Subtotal & Discount */}
          {cart.length > 0 && (
            <div className="pt-3 border-t-2 border-slate-200 space-y-2 text-base">
              <div className="flex justify-between text-slate-700 font-semibold">
                <span>Subtotal</span>
                <span className="font-extrabold text-slate-900">
                  {formatCurrency(subtotal, false)}
                </span>
              </div>

              <div className="flex justify-between items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDiscountInput(!showDiscountInput)}
                  className="min-h-[48px] px-3 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl text-base font-bold text-amber-950 flex items-center gap-2"
                >
                  <Tag className="w-5 h-5" />
                  <span>{cartDiscount > 0 ? `Discount ₹${cartDiscount}` : 'Add Discount'}</span>
                </button>
                {cartDiscount > 0 && (
                  <span className="font-extrabold text-rose-700">
                    - {formatCurrency(cartDiscount, false)}
                  </span>
                )}
              </div>

              {showDiscountInput && (
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  value={cartDiscount || ''}
                  onChange={(e) => setCartDiscount(parseFloat(e.target.value) || 0)}
                  placeholder="Discount amount (₹)"
                  className="w-full min-h-[48px] px-3 bg-white border-2 border-amber-400 rounded-xl text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              )}
            </div>
          )}
        </div>

        {/* Checkout Footer: Cash & UPI Only */}
        <div className="shrink-0 p-4 bg-slate-900 text-white border-t-2 border-slate-700 space-y-3 pb-safe">
          <div>
            <div className="text-base font-bold text-slate-200 mb-2">
              Payment
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'CASH', label: 'Cash', icon: '💵' },
                { id: 'UPI', label: 'UPI', icon: '📱' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectPaymentMethod(m.id as 'CASH' | 'UPI')}
                  className={`min-h-[56px] px-3 rounded-xl text-lg font-extrabold border-2 transition flex items-center justify-center gap-2 active:scale-[0.98] ${
                    uiPaymentMethod === m.id
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md'
                      : 'bg-slate-800 text-slate-100 border-slate-600 hover:bg-slate-700'
                  }`}
                >
                  <span className="text-xl" aria-hidden="true">{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || isSubmitting}
            onClick={handleCheckout}
            className="w-full min-h-[64px] px-5 py-3 bg-amber-400 hover:bg-amber-500 active:scale-[0.99] text-slate-950 font-extrabold rounded-xl text-lg shadow-xl flex items-center justify-between transition disabled:opacity-50"
          >
            <span className="flex flex-col text-left leading-tight">
              <span className="text-sm font-bold text-slate-900">Total</span>
              <span className="text-2xl font-extrabold text-slate-950">
                {formatCurrency(grandTotal, false)}
              </span>
            </span>

            <span className="flex items-center gap-2 bg-slate-950 text-amber-300 px-4 py-2.5 rounded-xl text-base font-extrabold">
              <span>{isSubmitting ? 'Saving...' : 'Complete Bill'}</span>
              <ArrowRight className="w-5 h-5" />
            </span>
          </button>
        </div>
      </div>

      {/* MOBILE STICKY CART BAR */}
      {cart.length > 0 && !isMobileCartOpen && (
        <div className="lg:hidden fixed bottom-[76px] left-3 right-3 z-30">
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(true)}
            className="w-full min-h-[64px] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border-2 border-amber-400 flex items-center justify-between gap-3 active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-3">
              <span className="min-w-[36px] h-9 px-2 rounded-full bg-amber-400 text-slate-950 font-extrabold text-base flex items-center justify-center">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
              <div className="text-left leading-tight">
                <div className="text-sm text-slate-200 font-bold">Total</div>
                <div className="text-xl font-extrabold text-amber-300">
                  {formatCurrency(grandTotal, false)}
                </div>
              </div>
            </div>

            <span className="bg-amber-400 text-slate-950 min-h-[48px] px-4 rounded-xl font-extrabold text-base flex items-center gap-1.5">
              <span>Checkout</span>
              <ArrowRight className="w-5 h-5" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
