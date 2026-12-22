import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { TrendingUp, DollarSign, BarChart3 } from 'lucide-react';
import { formatCurrency } from '../../lib/formatters';
import { storeService } from '../../services/storeService';
import { ProfitLossReport } from '../../types';

export const ProfitLossScreen: React.FC = () => {
  const { dateRange, setDateRange, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate } = useStore();
  const [report, setReport] = useState<ProfitLossReport | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      const now = new Date();
      let start = new Date(now);
      let end = new Date(now);

      if (dateRange === 'today') {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
      } else if (dateRange === 'yesterday') {
        start.setDate(now.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        end.setDate(now.getDate() - 1);
        end.setHours(23, 59, 59, 999);
      } else if (dateRange === 'week') {
        start.setDate(now.getDate() - 7);
        start.setHours(0, 0, 0, 0);
      } else if (dateRange === 'month') {
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
      } else if (dateRange === 'custom') {
        start = new Date(customStartDate);
        start.setHours(0, 0, 0, 0);
        end = new Date(customEndDate);
        end.setHours(23, 59, 59, 999);
      }

      const res = await storeService.getProfitLossReport(start, end);
      setReport(res);
    };

    fetchReport();
  }, [dateRange, customStartDate, customEndDate]);

  const summary = report?.summary || {
    total_revenue: 0,
    total_cogs: 0,
    gross_profit: 0,
    total_bills: 0,
    total_discounts: 0,
  };

  const totalExpenses = (report?.expenses_by_category || []).reduce(
    (sum, e) => sum + e.total_amount,
    0
  );

  const netProfit = summary.gross_profit - totalExpenses;
  const grossMargin = summary.total_revenue > 0
    ? Math.round((summary.gross_profit / summary.total_revenue) * 10000) / 100
    : 0;
  const netMargin = summary.total_revenue > 0
    ? Math.round((netProfit / summary.total_revenue) * 10000) / 100
    : 0;

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Header & Date Filter */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-amber-600 shrink-0" />
          <span>Profit & Loss</span>
        </h2>

        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto scrollbar-none">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: '7 Days' },
            { id: 'month', label: 'Month' },
            { id: 'custom', label: 'Dates' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDateRange(tab.id as 'today' | 'yesterday' | 'week' | 'month' | 'custom')}
              className={`min-h-[48px] px-3.5 rounded-lg text-base font-bold transition whitespace-nowrap shrink-0 ${
                dateRange === tab.id
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {dateRange === 'custom' && (
        <div className="bg-amber-50 p-4 rounded-2xl border-2 border-amber-300 flex flex-wrap items-center gap-3 text-base">
          <input
            type="date"
            value={customStartDate}
            onChange={(e) => setCustomStartDate(e.target.value)}
            className="min-h-[48px] px-3 bg-white border-2 border-amber-400 rounded-xl font-bold text-slate-900"
          />
          <span className="font-bold text-amber-950">to</span>
          <input
            type="date"
            value={customEndDate}
            onChange={(e) => setCustomEndDate(e.target.value)}
            className="min-h-[48px] px-3 bg-white border-2 border-amber-400 rounded-xl font-bold text-slate-900"
          />
        </div>
      )}

      {/* Main KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <span className="text-base font-bold text-slate-700 block">Sales</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatCurrency(summary.total_revenue, false)}
          </div>
          <div className="text-sm text-slate-600 font-bold mt-1">{summary.total_bills} bills</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <span className="text-base font-bold text-slate-700 block">Cost</span>
          <div className="text-2xl font-extrabold text-rose-700 mt-1">
            {formatCurrency(summary.total_cogs, false)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <span className="text-base font-bold text-slate-700 block">Gross Profit</span>
          <div className="text-2xl font-extrabold text-blue-800 mt-1">
            {formatCurrency(summary.gross_profit, false)}
          </div>
          <div className="text-sm text-blue-800 font-bold mt-1">{grossMargin}%</div>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-2xl border-2 border-slate-800 shadow-sm">
          <span className="text-base font-bold text-slate-200 block">Net Profit</span>
          <div className={`text-2xl font-extrabold mt-1 ${netProfit >= 0 ? 'text-amber-300' : 'text-rose-400'}`}>
            {formatCurrency(netProfit, false)}
          </div>
          <div className="text-sm text-slate-200 font-bold mt-1">{netMargin}%</div>
        </div>
      </div>

      {/* Category Profitability & Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Category Profit */}
        <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-600 shrink-0" />
            <h3 className="font-extrabold text-lg text-slate-900">By Category</h3>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {(report?.category_breakdown || []).map((cat, idx) => {
              const m = cat.revenue > 0 ? Math.round((cat.profit / cat.revenue) * 100) : 0;
              return (
                <div key={idx} className="p-4 flex items-center justify-between gap-2 text-base">
                  <div>
                    <div className="font-extrabold text-slate-900">{cat.category_name}</div>
                    <div className="text-sm text-slate-600">{cat.units_sold} sold • {formatCurrency(cat.revenue, false)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-emerald-700">{formatCurrency(cat.profit, false)}</div>
                    <div className="text-sm font-bold text-slate-700">{m}%</div>
                  </div>
                </div>
              );
            })}
            {(report?.category_breakdown || []).length === 0 && (
              <div className="py-8 text-center text-slate-600 font-bold text-base">No sales yet.</div>
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Sold</th>
                  <th className="py-3 px-4">Sales</th>
                  <th className="py-3 px-4">Profit</th>
                  <th className="py-3 px-4 text-right">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(report?.category_breakdown || []).map((cat, idx) => {
                  const m = cat.revenue > 0 ? Math.round((cat.profit / cat.revenue) * 100) : 0;
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{cat.category_name}</td>
                      <td className="py-3 px-4 font-bold text-slate-700">{cat.units_sold}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{formatCurrency(cat.revenue, false)}</td>
                      <td className="py-3 px-4 font-extrabold text-emerald-700">{formatCurrency(cat.profit, false)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{m}%</td>
                    </tr>
                  );
                })}
                {(report?.category_breakdown || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-600 font-bold">No sales yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-rose-700 shrink-0" />
              <span>Expenses</span>
            </h3>
            <span className="text-base font-extrabold text-rose-700">
              {formatCurrency(totalExpenses, false)}
            </span>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {(report?.expenses_by_category || []).map((exp, idx) => (
              <div key={idx} className="p-4 flex items-center justify-between gap-2 text-base">
                <div>
                  <div className="font-extrabold text-slate-900">{exp.category}</div>
                  <div className="text-sm text-slate-600">{exp.count} entries</div>
                </div>
                <div className="font-extrabold text-slate-900">{formatCurrency(exp.total_amount, false)}</div>
              </div>
            ))}
            {(report?.expenses_by_category || []).length === 0 && (
              <div className="py-8 text-center text-slate-600 font-bold text-base">No expenses yet.</div>
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead className="bg-slate-900 text-amber-300 font-bold text-sm">
                <tr>
                  <th className="py-3 px-4">Expense</th>
                  <th className="py-3 px-4">Count</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(report?.expenses_by_category || []).map((exp, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{exp.category}</td>
                    <td className="py-3 px-4 text-slate-700">{exp.count}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                      {formatCurrency(exp.total_amount, false)}
                    </td>
                  </tr>
                ))}
                {(report?.expenses_by_category || []).length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-600 font-bold">No expenses yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
