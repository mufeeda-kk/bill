import React from 'react';
import { useStore } from '../../context/StoreContext';
import { WifiOff } from 'lucide-react';

interface HeaderProps {
  onNavigate?: (tab: string) => void;
}

const SNOWFLAKES = [
  { left: '3%', size: 2.5, duration: 6.2, delay: -1.1, drift: 6, opacity: 0.75 },
  { left: '8%', size: 3.5, duration: 8.4, delay: -3.4, drift: -5, opacity: 0.9 },
  { left: '14%', size: 2, duration: 5.5, delay: -0.6, drift: 4, opacity: 0.65 },
  { left: '19%', size: 3, duration: 7.3, delay: -4.2, drift: -7, opacity: 0.8 },
  { left: '25%', size: 2.5, duration: 6.8, delay: -2.0, drift: 5, opacity: 0.7 },
  { left: '31%', size: 4, duration: 9.1, delay: -5.3, drift: -6, opacity: 0.85 },
  { left: '37%', size: 2, duration: 5.2, delay: -1.8, drift: 6, opacity: 0.6 },
  { left: '43%', size: 3, duration: 7.8, delay: -3.9, drift: -4, opacity: 0.85 },
  { left: '49%', size: 2.5, duration: 6.4, delay: -0.4, drift: 5, opacity: 0.75 },
  { left: '54%', size: 3.5, duration: 8.7, delay: -4.8, drift: -6, opacity: 0.9 },
  { left: '60%', size: 2, duration: 5.9, delay: -2.6, drift: 4, opacity: 0.65 },
  { left: '66%', size: 3, duration: 7.5, delay: -1.3, drift: -5, opacity: 0.8 },
  { left: '72%', size: 2.5, duration: 6.1, delay: -3.1, drift: 7, opacity: 0.75 },
  { left: '78%', size: 3.5, duration: 8.9, delay: -5.0, drift: -6, opacity: 0.85 },
  { left: '83%', size: 2, duration: 5.7, delay: -2.2, drift: 5, opacity: 0.65 },
  { left: '88%', size: 3, duration: 7.1, delay: -0.9, drift: -4, opacity: 0.8 },
  { left: '93%', size: 2.5, duration: 6.6, delay: -4.4, drift: 6, opacity: 0.75 },
  { left: '97%', size: 3, duration: 8.2, delay: -1.7, drift: -5, opacity: 0.85 },
];

export const Header: React.FC<HeaderProps> = () => {
  const { settings, isOnline } = useStore();

  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  const showSantaCap = (month === 11 && day >= 15) || (month === 0 && day === 1);

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-md border-b border-slate-800">
      {/* Small Offline Warning Only */}
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-500 text-slate-950 text-base font-bold px-4 py-2 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-5 h-5 shrink-0" />
          <span>Offline mode — saved on this phone</span>
        </div>
      )}

      {/* Logo, Full Shop Name & Seasonal Decorations */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 min-h-[64px] py-2.5 flex items-center gap-2.5 sm:gap-3">
        {/* Falling Snowflakes Layer (clipped to navy header; Santa cap stays unclipped) */}
        {showSantaCap && (
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
          >
            {SNOWFLAKES.map((flake, idx) => (
              <span
                key={idx}
                className="header-snowflake absolute top-0 rounded-full bg-white"
                style={
                  {
                    left: flake.left,
                    width: `${flake.size}px`,
                    height: `${flake.size}px`,
                    animationDuration: `${flake.duration}s`,
                    animationDelay: `${flake.delay}s`,
                    '--snow-drift': `${flake.drift}px`,
                    '--snow-opacity': flake.opacity,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div className="relative shrink-0 z-10">
          {showSantaCap && (
            <svg
              aria-hidden="true"
              viewBox="0 0 64 48"
              className="pointer-events-none select-none absolute -top-2.5 -left-2.5 w-8 h-6 -rotate-[25deg] z-10 drop-shadow-sm"
            >
              {/* Red cap body */}
              <path
                d="M12 31 C14 14, 30 6, 48 12 C52 13, 55 17, 52 20 C46 18, 41 21, 38 31 Z"
                fill="#dc2626"
                stroke="#991b1b"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Subtle highlight on cap */}
              <path
                d="M19 25 C22 15, 31 11, 41 13"
                fill="none"
                stroke="#f87171"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* White fur band */}
              <rect
                x="7"
                y="28"
                width="36"
                height="9"
                rx="4.5"
                fill="#ffffff"
                stroke="#e2e8f0"
                strokeWidth="1.2"
              />
              {/* White pom-pom */}
              <circle
                cx="53"
                cy="21"
                r="5.5"
                fill="#ffffff"
                stroke="#e2e8f0"
                strokeWidth="1.2"
              />
            </svg>
          )}
          <div className="w-11 h-11 rounded-lg bg-white p-0.5 border-2 border-amber-400 flex items-center justify-center shadow-sm overflow-hidden">
            <img
              src="/logo.jpg"
              alt={settings.store_name || 'Shop Logo'}
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <h1 className="relative z-10 flex-1 min-w-0 text-[16px] sm:text-xl font-extrabold tracking-tight text-amber-300 leading-tight break-words">
          {settings.store_name || 'VINTAGE CLOTHING STORE'}
        </h1>

        {/* Right-side Small Christmas Tree & Snowman (Inline SVG, ~28px) */}
        {showSantaCap && (
          <div
            aria-hidden="true"
            className="relative z-10 flex items-end gap-0.5 shrink-0 pointer-events-none select-none"
          >
            {/* Snowman */}
            <svg viewBox="0 0 28 32" className="w-6 h-7 shrink-0">
              {/* Bottom & middle snowballs */}
              <circle cx="14" cy="24" r="6.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
              <circle cx="14" cy="14" r="4.8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
              {/* Head */}
              <circle cx="14" cy="7.5" r="3.6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
              {/* Tiny red scarf */}
              <rect x="10.2" y="10.4" width="7.6" height="2" rx="1" fill="#dc2626" />
              <rect x="15.2" y="11.5" width="2" height="4.2" rx="0.8" fill="#dc2626" />
              {/* Eyes & carrot nose */}
              <circle cx="12.8" cy="7" r="0.65" fill="#0f172a" />
              <circle cx="15.2" cy="7" r="0.65" fill="#0f172a" />
              <polygon points="14,7.8 18,8.5 14,9.2" fill="#f97316" />
              {/* Buttons */}
              <circle cx="14" cy="15.5" r="0.7" fill="#0f172a" />
              <circle cx="14" cy="22.5" r="0.7" fill="#0f172a" />
              <circle cx="14" cy="25.5" r="0.7" fill="#0f172a" />
              {/* Tiny top hat */}
              <rect x="9.8" y="3.8" width="8.4" height="1.2" rx="0.5" fill="#0f172a" />
              <rect x="11.2" y="1" width="5.6" height="3.2" rx="0.5" fill="#1e293b" />
            </svg>

            {/* Christmas Tree */}
            <svg viewBox="0 0 28 32" className="w-6 h-7 shrink-0">
              {/* Trunk */}
              <rect x="12" y="25.5" width="4" height="5" rx="0.6" fill="#78350f" />
              {/* Tree tiers */}
              <polygon points="14,13 3,26 25,26" fill="#15803d" />
              <polygon points="14,8 5.5,19 22.5,19" fill="#16a34a" />
              <polygon points="14,3.5 8,12.5 20,12.5" fill="#22c55e" />
              {/* Star */}
              <circle cx="14" cy="3" r="2" fill="#fbbf24" />
              {/* Tiny ornaments */}
              <circle cx="11.5" cy="16" r="1.2" fill="#ef4444" />
              <circle cx="16.8" cy="18" r="1.2" fill="#fbbf24" />
              <circle cx="9.8" cy="23" r="1.2" fill="#60a5fa" />
              <circle cx="17.8" cy="23.5" r="1.2" fill="#ef4444" />
            </svg>
          </div>
        )}
      </div>
    </header>
  );
};
