import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { 
  Shirt, Award, TrendingUp, AlertTriangle, Search, 
  Calendar, ChevronDown, CheckCircle2, ArrowUpDown
} from 'lucide-react';
import { formatCurrency } from '../../lib/formatters';
import { ProductSalesStat } from '../../types';

export const ModelSalesReportScreen: React.FC = () => {
  const { bills, products, categories } = useStore();

  const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom'>('month');
  const [customStart, setCustomStart] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'units' | 'revenue' | 'stock'>('units');

  // Compute date bounds
  const dateBounds = useMemo(() => {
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
    } else if (dateFilter === 'custom') {
      const s = new Date(customStart);
      s.setHours(0, 0, 0, 0);
      const e = new Date(customEnd);
      e.setHours(23, 59, 59, 999);
      return { start: s, end: e };
    }

    return { start, end };
  }, [dateFilter, customStart, customEnd]);

  // Aggregate actual sales per product model from real database bills
  const salesStats: ProductSalesStat[] = useMemo(() => {
    const map = new Map<string, ProductSalesStat>();

    // Seed map with all active products so shop sees entire catalogue stock
    products.forEach((prod) => {
      map.set(prod.id, {
        product_id: prod.id,
        product_name: prod.name,
        sku: prod.sku,
        category_name: prod.category_name || 'Uncategorized',
        units_sold: 0,
        total_sales: 0,
        total_profit: 0,
        available_stock: prod.available_stock,
        current_selling_price: prod.current_selling_price,
        current_cost_price: prod.current_cost_price,
        low_stock_threshold: prod.low_stock_threshold,
      });
    });

    const sTime = dateBounds.start.getTime();
    const eTime = dateBounds.end.getTime();

    // Iterate real completed bills
    bills.forEach((bill) => {
      if (bill.status !== 'COMPLETED') return;
      const bTime = new Date(bill.bill_date).getTime();
      if (bTime < sTime || bTime > eTime) return;

      const items = bill.items || [];
      items.forEach((item) => {
        let entry = map.get(item.product_id);
        if (!entry) {
          // In case item was from an archived product
          entry = {
            product_id: item.product_id,
            product_name: item.product_name,
            sku: item.sku,
            category_name: 'Fashion Item',
            units_sold: 0,
            total_sales: 0,
            total_profit: 0,
            available_stock: 0,
            current_selling_price: item.unit_selling_price,
            current_cost_price: item.unit_cost_price,
            low_stock_threshold: 5,
          };
          map.set(item.product_id, entry);
        }

        entry.units_sold += item.quantity;
        entry.total_sales += item.line_total;
        entry.total_profit += item.line_profit || (item.line_total - item.line_cost);
      });
    });

    return Array.from(map.values());
  }, [bills, products, dateBounds]);

  // Filter & Sort
  const filteredStats = useMemo(() => {
    return salesStats
      .filter((item) => {
        if (selectedCategory !== 'ALL' && item.category_name !== selectedCategory) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesName = item.product_name.toLowerCase().includes(q);
          const matchesSku = item.sku.toLowerCase().includes(q);
          if (!matchesName && !matchesSku) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'units') return b.units_sold - a.units_sold;
        if (sortBy === 'revenue') return b.total_sales - a.total_sales;
        if (sortBy === 'stock') return a.available_stock - b.available_stock;
        return 0;
      });
  }, [salesStats, selectedCategory, searchQuery, sortBy]);

  // Summary KPIs
  const topSeller = useMemo(() => {
    const sorted = [...salesStats].sort((a, b) => b.units_sold - a.units_sold);
    return sorted[0]?.units_sold > 0 ? sorted[0] : null;
  }, [salesStats]);

  const totalUnitsSold = useMemo(() => {
    return salesStats.reduce((sum, it) => sum + it.units_sold, 0);
  }, [salesStats]);

  const totalModelRevenue = useMemo(() => {
    return salesStats.reduce((sum, it) => sum + it.total_sales, 0);
  }, [salesStats]);

  const modelsNeedingRestock = useMemo(() => {
    return products.filter((p) => p.is_active && p.available_stock <= p.low_stock_threshold).length;
  }, [products]);

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <Shirt className="w-6 h-6 text-amber-600 shrink-0" />
          <span>Sales Report</span>
        </h2>

        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto scrollbar-none">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: '7 Days' },
            { id: 'month', label: 'Month' },
            { id: 'all', label: 'All' },
            { id: 'custom', label: 'Dates' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDateFilter(tab.id as 'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom')}
              className={`min-h-[48px] px-3.5 rounded-lg text-base font-bold transition whitespace-nowrap shrink-0 ${
                dateFilter === tab.id
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Pickers */}
      {dateFilter === 'custom' && (
        <div className="bg-amber-50 p-4 rounded-2xl border-2 border-amber-300 flex flex-wrap items-center gap-3 text-base">
          <Calendar className="w-5 h-5 text-amber-800" />
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="min-h-[48px] px-3 bg-white border-2 border-amber-400 rounded-xl font-bold text-slate-900"
          />
          <span className="font-bold text-amber-950">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="min-h-[48px] px-3 bg-white border-2 border-amber-400 rounded-xl font-bold text-slate-900"
          />
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-base font-bold">Top Item</span>
            <Award className="w-5 h-5 text-amber-600 shrink-0" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 truncate">
            {topSeller ? topSeller.product_name : 'No sales'}
          </div>
          <div className="text-base text-amber-800 font-bold mt-0.5">
            {topSeller ? `${topSeller.units_sold} sold` : '—'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-base font-bold">Sold Units</span>
            <TrendingUp className="w-5 h-5 text-emerald-700 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{totalUnitsSold}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="text-base font-bold">Sales</span>
            <span className="text-amber-700 font-extrabold text-lg">₹</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {formatCurrency(totalModelRevenue, false)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border-2 border-rose-200 shadow-sm">
          <div className="flex items-center justify-between text-rose-800 mb-1">
            <span className="text-base font-bold">Low Stock</span>
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700">{modelsNeedingRestock}</div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search item or SKU..."
            aria-label="Search report"
            className="w-full min-h-[52px] pl-11 pr-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full min-h-[52px] appearance-none pl-3 pr-9 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <ChevronDown className="w-5 h-5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'units' | 'revenue' | 'stock')}
              className="w-full min-h-[52px] appearance-none pl-3 pr-9 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900"
            >
              <option value="units">Most Sold</option>
              <option value="revenue">Top Sales</option>
              <option value="stock">Low Stock</option>
            </select>
            <ArrowUpDown className="w-5 h-5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* MOBILE: Report Cards */}
      <div className="md:hidden space-y-3">
        {filteredStats.map((item, idx) => {
          const isLowStock = item.available_stock <= item.low_stock_threshold;
          const isOutOfStock = item.available_stock <= 0;

          return (
            <div
              key={item.product_id}
              className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-amber-800">#{idx + 1} • {item.category_name}</div>
                  <div className="font-extrabold text-lg text-slate-900 break-words">{item.product_name}</div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-xl text-sm font-extrabold border shrink-0 ${
                    isOutOfStock
                      ? 'bg-rose-100 text-rose-900 border-rose-300'
                      : isLowStock
                      ? 'bg-amber-100 text-amber-950 border-amber-400'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  }`}
                >
                  {item.available_stock} left
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-base">
                <div>
                  <div className="text-sm font-bold text-slate-600">Sold</div>
                  <div className="font-extrabold text-slate-900">{item.units_sold} pcs</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-600">Sales</div>
                  <div className="font-extrabold text-emerald-700">{formatCurrency(item.total_sales, false)}</div>
                </div>
              </div>
            </div>
          );
        })}

        {filteredStats.length === 0 && (
          <div className="bg-white rounded-2xl border-2 border-slate-200 py-10 text-center text-slate-600 font-bold text-base">
            No items found.
          </div>
        )}
      </div>

      {/* LAPTOP: Report Table */}
      <div className="hidden md:block bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-base">
            <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
              <tr>
                <th className="py-3.5 px-4">#</th>
                <th className="py-3.5 px-4">Item</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Sold</th>
                <th className="py-3.5 px-4 text-right">Sales</th>
                <th className="py-3.5 px-4 text-center">Stock</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStats.map((item, idx) => {
                const isTopThree = idx < 3 && item.units_sold > 0;
                const isLowStock = item.available_stock <= item.low_stock_threshold;
                const isOutOfStock = item.available_stock <= 0;

                return (
                  <tr key={item.product_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">
                      {isTopThree ? (
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-950'
                              : 'bg-amber-200 text-amber-950'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      ) : (
                        <span>#{idx + 1}</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{item.product_name}</div>
                      <div className="text-sm text-slate-600 font-mono">{item.sku}</div>
                    </td>

                    <td className="py-3 px-4 text-slate-800">{item.category_name}</td>

                    <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                      {item.units_sold} pcs
                    </td>

                    <td className="py-3 px-4 text-right font-extrabold text-emerald-700">
                      {formatCurrency(item.total_sales, false)}
                    </td>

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
                        {item.available_stock}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      {isOutOfStock ? (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-rose-800 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-300">
                          <AlertTriangle className="w-4 h-4" />
                          Out
                        </span>
                      ) : isLowStock ? (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-950 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-400">
                          <AlertTriangle className="w-4 h-4" />
                          Low
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-300">
                          <CheckCircle2 className="w-4 h-4" />
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredStats.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-600 font-bold">
                    No items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
