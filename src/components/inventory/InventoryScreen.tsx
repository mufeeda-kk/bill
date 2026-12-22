import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { 
  Boxes, Plus, History, AlertTriangle, 
  Search, X, ChevronDown, Trash2
} from 'lucide-react';
import { formatCurrency, formatKolkataDateTime } from '../../lib/formatters';
import { storeService } from '../../services/storeService';
import { Product, StockMovement } from '../../types';

export const InventoryScreen: React.FC = () => {
  const { products, categories, adjustStock, addStockPurchase, deleteStockMovement, refreshData } = useStore();
  const [activeView, setActiveView] = useState<'stock' | 'movements'>('stock');
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  // Simple Add Stock Modal
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [addStockProdId, setAddStockProdId] = useState('');
  const [addStockQty, setAddStockQty] = useState('');
  const [addStockCost, setAddStockCost] = useState('');
  const [addStockSell, setAddStockSell] = useState('');
  const [addStockSubmitting, setAddStockSubmitting] = useState(false);
  const [addStockError, setAddStockError] = useState<string | null>(null);

  // Adjustment Modal (Damage / Physical Count / Loss)
  const [adjustProd, setAdjustProd] = useState<Product | null>(null);
  const [adjustmentType, setAdjustmentType] = useState<'IN' | 'OUT' | 'DAMAGE' | 'LOST' | 'PHYSICAL_COUNT'>('DAMAGE');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  React.useEffect(() => {
    if (activeView === 'movements') {
      storeService.getStockMovements().then(setMovements);
    }
  }, [activeView]);

  // Open Add Stock modal
  const handleOpenAddStock = (prod?: Product) => {
    const targetProd = prod || products[0];
    if (targetProd) {
      setAddStockProdId(targetProd.id);
      setAddStockCost(targetProd.current_cost_price.toString());
      setAddStockSell(targetProd.current_selling_price.toString());
    } else {
      setAddStockProdId('');
      setAddStockCost('');
      setAddStockSell('');
    }
    setAddStockQty('');
    setAddStockError(null);
    setIsAddStockOpen(true);
  };

  const handleSelectAddProduct = (pId: string) => {
    setAddStockProdId(pId);
    const prod = products.find((p) => p.id === pId);
    if (prod) {
      setAddStockCost(prod.current_cost_price.toString());
      setAddStockSell(prod.current_selling_price.toString());
    }
  };

  const handleConfirmAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addStockProdId) return setAddStockError('Please select a product');
    const q = parseInt(addStockQty);
    if (isNaN(q) || q <= 0) return setAddStockError('Quantity must be greater than 0');
    const cp = parseFloat(addStockCost);
    if (isNaN(cp) || cp < 0) return setAddStockError('Valid purchased rate required');
    const sp = parseFloat(addStockSell);
    if (isNaN(sp) || sp < 0) return setAddStockError('Valid selling rate required');

    setAddStockSubmitting(true);
    setAddStockError(null);

    try {
      const res = await addStockPurchase({
        total_amount: q * cp,
        items: [
          {
            product_id: addStockProdId,
            quantity: q,
            purchase_price: cp,
            selling_price: sp,
            total_amount: q * cp,
            update_selling_price: true,
          },
        ],
      });

      if (res.success) {
        setIsAddStockOpen(false);
        await refreshData();
      } else {
        setAddStockError(res.message || 'Failed to add stock');
      }
    } catch (err: unknown) {
      setAddStockError(err instanceof Error ? err.message : 'Error adding stock');
    } finally {
      setAddStockSubmitting(false);
    }
  };

  // Confirm stock adjustment
  const handleConfirmAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProd) return;
    const q = parseInt(adjustQty);
    if (isNaN(q) || q <= 0) return setAdjustError('Quantity must be greater than 0');
    if (!adjustReason.trim()) return setAdjustError('Reason is required for audit history');

    setAdjustSubmitting(true);
    setAdjustError(null);

    const res = await adjustStock({
      product_id: adjustProd.id,
      adjustment_type: adjustmentType,
      quantity: q,
      reason: adjustReason,
    });

    setAdjustSubmitting(false);

    if (res.success) {
      setAdjustProd(null);
      await refreshData();
      if (activeView === 'movements') {
        storeService.getStockMovements().then(setMovements);
      }
    } else {
      setAdjustError(res.message || 'Failed to adjust stock');
    }
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.is_active) return false;
      if (selectedCat !== 'ALL' && p.category_name !== selectedCat) return false;
      if (onlyLowStock && p.available_stock > p.low_stock_threshold) return false;
      const q = search.toLowerCase().trim();
      return !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, selectedCat, onlyLowStock, search]);

  // Overall Stock Valuation
  const totalStockUnits = useMemo(() => {
    return products.reduce((sum, p) => p.is_active ? sum + p.available_stock : sum, 0);
  }, [products]);

  const totalStockCostValuation = useMemo(() => {
    return products.reduce((sum, p) => p.is_active ? sum + (p.available_stock * p.current_cost_price) : sum, 0);
  }, [products]);

  const lowStockCount = useMemo(() => {
    return products.filter((p) => p.is_active && p.available_stock <= p.low_stock_threshold && p.available_stock > 0).length;
  }, [products]);

  const outOfStockCount = useMemo(() => {
    return products.filter((p) => p.is_active && p.available_stock <= 0).length;
  }, [products]);

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <Boxes className="w-6 h-6 text-amber-600 shrink-0" />
          <span>Stock</span>
        </h2>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveView('stock')}
              className={`min-h-[48px] px-4 rounded-lg text-base font-bold transition ${
                activeView === 'stock'
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              Stock
            </button>
            <button
              type="button"
              onClick={() => setActiveView('movements')}
              className={`min-h-[48px] px-4 rounded-lg text-base font-bold transition flex items-center justify-center gap-1.5 ${
                activeView === 'movements'
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <History className="w-5 h-5 shrink-0" />
              <span>Log</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleOpenAddStock()}
            className="min-h-[48px] px-5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base shadow-sm border-2 border-amber-500 flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-5 h-5 shrink-0" />
            <span>Add Stock</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="text-base font-bold text-slate-700">Total Units</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalStockUnits}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="text-base font-bold text-slate-700">Stock Value</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatCurrency(totalStockCostValuation, false)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOnlyLowStock(!onlyLowStock)}
          className={`p-4 rounded-2xl border-2 text-left transition ${
            onlyLowStock
              ? 'bg-amber-100 border-amber-500'
              : 'bg-white border-amber-300 hover:bg-amber-50'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-base font-bold text-amber-950">Low Stock</span>
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-amber-950 mt-1">{lowStockCount}</div>
        </button>

        <div className="bg-white p-4 rounded-2xl border-2 border-rose-200 shadow-sm">
          <div className="text-base font-bold text-rose-800">Out of Stock</div>
          <div className="text-2xl font-extrabold text-rose-700 mt-1">{outOfStockCount}</div>
        </div>
      </div>

      {activeView === 'stock' ? (
        <>
          {/* Search & Category */}
          <div className="bg-white p-3 sm:p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or SKU..."
                aria-label="Search stock"
                className="w-full min-h-[52px] pl-11 pr-12 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="relative">
              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                className="w-full sm:w-auto min-h-[52px] appearance-none pl-4 pr-10 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
              <ChevronDown className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
            </div>
          </div>

          {/* MOBILE: Stock Cards */}
          <div className="md:hidden space-y-3">
            {filteredProducts.map((p) => {
              const isLowStock = p.available_stock <= p.low_stock_threshold;
              const isOutOfStock = p.available_stock <= 0;

              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-lg text-slate-900 break-words">{p.name}</div>
                      <div className="text-sm text-slate-600 font-mono">
                        {p.category_name || 'Item'} • {p.sku}
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-xl text-sm font-extrabold border whitespace-nowrap shrink-0 ${
                        isOutOfStock
                          ? 'bg-rose-100 text-rose-900 border-rose-300'
                          : isLowStock
                          ? 'bg-amber-100 text-amber-950 border-amber-400'
                          : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      }`}
                    >
                      {p.available_stock} left
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-center text-sm">
                    <div>
                      <div className="font-bold text-slate-600">Cost</div>
                      <div className="font-extrabold text-slate-900">{formatCurrency(p.current_cost_price, false)}</div>
                    </div>
                    <div>
                      <div className="font-bold text-slate-600">Price</div>
                      <div className="font-extrabold text-slate-900">{formatCurrency(p.current_selling_price, false)}</div>
                    </div>
                    <div>
                      <div className="font-bold text-slate-600">Value</div>
                      <div className="font-extrabold text-slate-900">{formatCurrency(p.available_stock * p.current_cost_price, false)}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAddStock(p)}
                      className="min-h-[48px] px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Add Stock</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustProd(p);
                        setAdjustmentType('DAMAGE');
                        setAdjustQty('');
                        setAdjustReason('');
                        setAdjustError(null);
                      }}
                      className="min-h-[48px] px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 font-bold rounded-xl text-base"
                    >
                      Adjust
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="bg-white rounded-2xl border-2 border-slate-200 py-10 text-center text-slate-600 text-base font-bold">
                No products found.
              </div>
            )}
          </div>

          {/* LAPTOP: Stock Table */}
          <div className="hidden md:block bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
                  <tr>
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-center">Stock</th>
                    <th className="py-3.5 px-4 text-right">Cost</th>
                    <th className="py-3.5 px-4 text-right">Price</th>
                    <th className="py-3.5 px-4 text-right">Value</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredProducts.map((p) => {
                    const isLowStock = p.available_stock <= p.low_stock_threshold;
                    const isOutOfStock = p.available_stock <= 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="text-sm text-slate-600 font-mono">{p.sku}</div>
                        </td>

                        <td className="py-3 px-4 text-slate-800">{p.category_name || 'Item'}</td>

                        <td className="py-3 px-4 text-center">
                          <span
                            className={`font-mono font-bold px-3 py-1 rounded-xl text-sm border ${
                              isOutOfStock
                                ? 'bg-rose-100 text-rose-900 border-rose-300'
                                : isLowStock
                                ? 'bg-amber-100 text-amber-950 border-amber-400'
                                : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            }`}
                          >
                            {p.available_stock}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-bold text-slate-700">
                          {formatCurrency(p.current_cost_price, false)}
                        </td>

                        <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                          {formatCurrency(p.current_selling_price, false)}
                        </td>

                        <td className="py-3 px-4 text-right font-bold text-slate-900">
                          {formatCurrency(p.available_stock * p.current_cost_price, false)}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenAddStock(p)}
                              className="min-h-[44px] px-3 bg-amber-100 hover:bg-amber-200 border border-amber-400 text-slate-950 font-bold rounded-xl text-sm"
                            >
                              + Stock
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustProd(p);
                                setAdjustmentType('DAMAGE');
                                setAdjustQty('');
                                setAdjustReason('');
                                setAdjustError(null);
                              }}
                              className="min-h-[44px] px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 font-bold rounded-xl text-sm"
                            >
                              Adjust
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-600 font-bold">
                        No products found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Audit Log */
        <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="font-extrabold text-base text-slate-900">Stock Log</span>
            <span className="text-base font-bold text-slate-600">{movements.length}</span>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {movements.slice(0, 50).map((m) => {
              const isPositive = m.quantity_change > 0;
              return (
                <div key={m.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-base text-slate-900 break-words">
                        {m.product_name || m.product_sku || 'Product'}
                      </div>
                      <div className="text-sm text-slate-600">{formatKolkataDateTime(m.created_at)}</div>
                    </div>
                    <span
                      className={`font-mono font-extrabold text-lg shrink-0 ${
                        isPositive ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isPositive ? `+${m.quantity_change}` : m.quantity_change}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="px-2.5 py-0.5 rounded-lg font-bold bg-slate-100 text-slate-800">
                      {m.movement_type}
                    </span>
                    <span className="font-bold text-slate-900">New: {m.new_quantity}</span>
                  </div>
                  {(m.reason || m.reference_type) && (
                    <div className="text-sm text-slate-700">{m.reason || m.reference_type}</div>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm(`Delete this stock adjustment record for "${m.product_name || 'Item'}"?`)) {
                        await deleteStockMovement(m.id);
                        setMovements((prev) => prev.filter((item) => item.id !== m.id));
                      }
                    }}
                    className="w-full min-h-[48px] bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 rounded-xl font-bold text-base flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-5 h-5" />
                    <span>Delete</span>
                  </button>
                </div>
              );
            })}
            {movements.length === 0 && (
              <div className="py-10 text-center text-slate-600 font-bold text-base">
                No stock log yet.
              </div>
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Change</th>
                  <th className="py-3 px-4 text-right">New</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {movements.slice(0, 50).map((m) => {
                  const isPositive = m.quantity_change > 0;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 text-slate-700 text-sm whitespace-nowrap">
                        {formatKolkataDateTime(m.created_at)}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {m.product_name || m.product_sku || 'Product'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-lg text-sm font-bold bg-slate-100 text-slate-800">
                          {m.movement_type}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-extrabold font-mono ${
                          isPositive ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isPositive ? `+${m.quantity_change}` : m.quantity_change}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {m.new_quantity}
                      </td>
                      <td className="py-3 px-4 text-slate-700 text-sm truncate max-w-xs">
                        {m.reason || m.reference_type || '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm(`Delete this stock adjustment record for "${m.product_name || 'Item'}"?`)) {
                              await deleteStockMovement(m.id);
                              setMovements((prev) => prev.filter((item) => item.id !== m.id));
                            }
                          }}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl"
                          aria-label="Delete log entry"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {movements.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-600 font-bold">
                      No stock log yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Stock Modal */}
      {isAddStockOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[92vh] overflow-y-auto border-2 border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-amber-300 flex items-center gap-2">
                <Plus className="w-5 h-5" />
                <span>Add Stock</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddStockOpen(false)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleConfirmAddStock} className="p-4 space-y-4 text-base">
              {addStockError && (
                <div className="p-3 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>{addStockError}</span>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-900 block mb-1">Product</label>
                <select
                  required
                  value={addStockProdId}
                  onChange={(e) => handleSelectAddProduct(e.target.value)}
                  className="w-full min-h-[52px] px-3 border-2 border-slate-300 rounded-xl font-bold text-slate-900 bg-white focus:ring-2 focus:ring-amber-400"
                >
                  <option value="">Select product...</option>
                  {products.filter((p) => p.is_active).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.available_stock} left)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={addStockQty}
                  onChange={(e) => setAddStockQty(e.target.value)}
                  placeholder="25"
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl font-mono text-lg font-bold text-slate-900 focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-900 block mb-1">Cost Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={addStockCost}
                    onChange={(e) => setAddStockCost(e.target.value)}
                    placeholder="450"
                    className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-900 block mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={addStockSell}
                    onChange={(e) => setAddStockSell(e.target.value)}
                    placeholder="999"
                    className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddStockOpen(false)}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addStockSubmitting}
                  className="min-h-[52px] px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl disabled:opacity-50"
                >
                  {addStockSubmitting ? 'Saving...' : 'Save Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustProd && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-lg text-amber-300">Adjust Stock</h3>
                <p className="text-base text-slate-200 truncate">{adjustProd.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustProd(null)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800 shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleConfirmAdjust} className="p-4 space-y-4 text-base">
              {adjustError && (
                <div className="p-3 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>{adjustError}</span>
                </div>
              )}

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-300 flex items-center justify-between">
                <span className="text-slate-700 font-bold">Now in stock:</span>
                <span className="font-extrabold font-mono text-slate-900 text-xl">
                  {adjustProd.available_stock}
                </span>
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1">Type</label>
                <select
                  value={adjustmentType}
                  onChange={(e) => setAdjustmentType(e.target.value as any)}
                  className="w-full min-h-[52px] px-3 border-2 border-slate-300 rounded-xl font-bold text-slate-900 bg-white"
                >
                  <option value="DAMAGE">Damaged (-)</option>
                  <option value="LOST">Lost (-)</option>
                  <option value="PHYSICAL_COUNT">Set Count</option>
                  <option value="IN">Found (+)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="2"
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl font-mono text-lg font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Enter reason"
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl text-base"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustProd(null)}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  className="min-h-[52px] px-4 bg-slate-900 hover:bg-slate-800 text-amber-300 font-extrabold rounded-xl disabled:opacity-50"
                >
                  {adjustSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
