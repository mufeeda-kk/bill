import React from 'react';
import {
  Home, ShoppingCart, Shirt, Boxes,
  ReceiptText, TrendingUp, BarChart3, Settings
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onTabChange }) => {
  const { cart } = useStore();

  const laptopNavItems = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'billing', label: 'Billing', icon: ShoppingCart, badge: cart.length > 0 ? cart.length : null },
    { id: 'products', label: 'Products', icon: Shirt },
    { id: 'inventory', label: 'Stock', icon: Boxes },
    { id: 'bills', label: 'History', icon: ReceiptText },
    { id: 'model-sales', label: 'Sales Report', icon: BarChart3 },
    { id: 'profit-loss', label: 'Profit & Loss', icon: TrendingUp },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const mobileNavItems = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'billing', label: 'Billing', icon: ShoppingCart, badge: cart.length > 0 ? cart.length : null },
    { id: 'products', label: 'Products', icon: Shirt },
    { id: 'bills', label: 'History', icon: ReceiptText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Laptop Top Navigation Bar */}
      <nav
        aria-label="Main navigation"
        className="hidden md:block bg-slate-900 border-b border-slate-800 shadow-md"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1.5 py-2 overflow-x-auto scrollbar-none">
            {laptopNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2 min-h-[48px] px-4 rounded-xl text-base font-bold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge !== null && item.badge !== undefined && (
                    <span
                      className={`text-sm px-2 py-0.5 rounded-full font-extrabold ${
                        isActive ? 'bg-slate-950 text-amber-300' : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation Bar: Home, Billing, Products, History, Settings */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t-2 border-slate-700 z-50 pb-safe shadow-2xl"
      >
        <div className="grid grid-cols-5 items-stretch px-1 py-1.5">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[56px] px-0.5 rounded-xl transition-colors active:bg-slate-800 ${
                  isActive
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-100 hover:bg-slate-800'
                }`}
              >
                <span className="relative">
                  <Icon className="w-6 h-6" />
                  {item.badge !== null && item.badge !== undefined && (
                    <span className="absolute -top-2 -right-3 bg-rose-600 text-white text-xs font-extrabold min-w-[20px] h-[20px] px-1 rounded-full flex items-center justify-center border border-slate-900">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className="text-xs font-bold mt-1 leading-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
