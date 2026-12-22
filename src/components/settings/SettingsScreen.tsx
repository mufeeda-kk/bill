import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Smartphone, ShieldCheck, Download, Upload,
  CheckCircle, Store, LogOut, AlertTriangle, Database, Trash2,
  RefreshCw, Wifi, WifiOff
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatKolkataDateTime, formatKolkataTime } from '../../lib/formatters';
import { isSupabaseConfigured, getSupabaseCredentials } from '../../lib/supabase';
import { EXCHANGE_DAYS_STORAGE_KEY, getExchangePolicyDays } from '../../lib/whatsapp';
import { DatabaseConfigModal } from './DatabaseConfigModal';

export const SettingsScreen: React.FC = () => {
  const {
    settings, updateSettings, authorizedDevices,
    revokeDevice, currentDevice, logoutDevice, refreshData,
    resetAllBusinessData, clearAllBillsAndSales,
    isOnline, syncStatus, lastSyncTime
  } = useStore();

  const [isDbModalOpen, setIsDbModalOpen] = useState(false);
  const currentCreds = getSupabaseCredentials();

  const [clearBillsPasscode, setClearBillsPasscode] = useState('');
  const [clearBillsConfirmText, setClearBillsConfirmText] = useState('');
  const [isClearingBills, setIsClearingBills] = useState(false);
  const [clearBillsMessage, setClearBillsMessage] = useState<string | null>(null);

  const [resetPasscode, setResetPasscode] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const [storeName, setStoreName] = useState(settings.store_name || '');
  const [tagline, setTagline] = useState(settings.tagline || '');
  const [phone, setPhone] = useState(settings.phone || '');
  const [address, setAddress] = useState(settings.address || '');
  const [upiId, setUpiId] = useState(settings.upi_id || '');
  const [enrollmentPasscode, setEnrollmentPasscode] = useState(settings.enrollment_passcode || '');
  const [exchangeDays, setExchangeDays] = useState<string>(() => String(getExchangePolicyDays()));

  // Sync form inputs whenever saved settings finish loading or update
  useEffect(() => {
    if (!settings?.id) return;
    setStoreName(settings.store_name || '');
    setTagline(settings.tagline || '');
    setPhone(settings.phone || '');
    setAddress(settings.address || '');
    setUpiId(settings.upi_id || '');
    setEnrollmentPasscode(settings.enrollment_passcode || '');
  }, [settings]);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const handleSaveStoreInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      store_name: storeName,
      tagline,
      phone,
      address,
      upi_id: upiId,
      enrollment_passcode: enrollmentPasscode,
    });
    const parsedDays = parseInt(exchangeDays, 10);
    const safeDays = Number.isFinite(parsedDays) && parsedDays >= 0 ? parsedDays : 7;
    try {
      window.localStorage.setItem(EXCHANGE_DAYS_STORAGE_KEY, String(safeDays));
    } catch {
      // ignore storage errors
    }
    setExchangeDays(String(safeDays));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleDownloadBackup = () => {
    const jsonStr = storeService.exportDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VCS_Store_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupNotice('Store data backup downloaded successfully to your device.');
    setTimeout(() => setBackupNotice(null), 5000);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const text = ev.target?.result as string;
      const ok = storeService.importDataJSON(text);
      if (ok) {
        await refreshData();
        setBackupNotice('Store data restored successfully!');
      } else {
        setBackupNotice('Failed to restore backup: Invalid JSON format.');
      }
      setTimeout(() => setBackupNotice(null), 5000);
    };
    reader.readAsText(file);
  };

  const activeDeviceCount = authorizedDevices.filter((d) => d.is_active).length;
  const maxDevices = settings.max_authorized_devices || 3;

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <Store className="w-6 h-6 text-amber-600 shrink-0" />
          <span>Settings</span>
        </h2>
      </div>

      {savedSuccess && (
        <div
          role="status"
          className="p-4 bg-emerald-50 border-2 border-emerald-400 text-emerald-950 rounded-xl text-base font-bold flex items-center gap-2"
        >
          <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>Saved!</span>
        </div>
      )}

      {backupNotice && (
        <div
          role="status"
          className="p-4 bg-blue-50 border-2 border-blue-400 text-blue-950 rounded-xl text-base font-bold flex items-center gap-2"
        >
          <CheckCircle className="w-5 h-5 text-blue-700 shrink-0" />
          <span>{backupNotice}</span>
        </div>
      )}

      {/* Database, Sync Status & Manual Sync (Moved from Header) */}
      <div
        className={`p-4 rounded-2xl border-2 shadow-sm space-y-3 ${
          isSupabaseConfigured
            ? 'bg-white border-emerald-400'
            : 'bg-amber-50 border-amber-500'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-2 ${
                isSupabaseConfigured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-amber-100 text-amber-900 border-amber-400'
              }`}
            >
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-900">Database & Sync</h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span
                  className={`text-sm font-bold px-2.5 py-0.5 rounded-lg border ${
                    isSupabaseConfigured
                      ? 'bg-emerald-100 text-emerald-950 border-emerald-300'
                      : 'bg-amber-200 text-slate-950 border-amber-400'
                  }`}
                >
                  {isSupabaseConfigured ? 'Connected' : 'Local Only'}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-bold px-2.5 py-0.5 rounded-lg border ${
                    !isOnline
                      ? 'bg-amber-200 text-slate-950 border-amber-400'
                      : syncStatus === 'connected'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      : syncStatus === 'connecting'
                      ? 'bg-yellow-50 text-yellow-900 border-yellow-300'
                      : 'bg-rose-50 text-rose-900 border-rose-300'
                  }`}
                >
                  {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                  <span>
                    {!isOnline
                      ? 'Offline'
                      : syncStatus === 'connected'
                      ? 'Live Sync'
                      : syncStatus === 'connecting'
                      ? 'Syncing...'
                      : 'Disconnected'}
                  </span>
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-1">
                Last sync: {formatKolkataTime(lastSyncTime)}
                {isSupabaseConfigured && currentCreds.url
                  ? ` • ${currentCreds.url.replace(/^https:\/\//, '').slice(0, 22)}...`
                  : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => refreshData()}
            className="min-h-[52px] px-4 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-xl text-base font-extrabold flex items-center justify-center gap-2 transition"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Sync Now</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDbModalOpen(true)}
            className={`min-h-[52px] px-4 rounded-xl text-base font-extrabold flex items-center justify-center gap-2 transition border-2 ${
              isSupabaseConfigured
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                : 'bg-amber-400 hover:bg-amber-500 text-slate-950 border-amber-500'
            }`}
          >
            <Database className="w-5 h-5" />
            <span>{isSupabaseConfigured ? 'Database Settings' : 'Connect Database'}</span>
          </button>
        </div>
      </div>

      {/* Store Info & Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Store Details Form */}
        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
          <h3 className="font-extrabold text-lg text-slate-900 mb-3 flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Shop Details</span>
          </h3>

          <form onSubmit={handleSaveStoreInfo} className="space-y-3.5 text-base">
            <div>
              <label className="font-bold text-slate-900 block mb-1">Shop Name</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="font-bold text-slate-900 block mb-1">Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-900 block mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1">UPI ID</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 font-mono text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-900 block mb-1">Address</label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full p-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 text-slate-900"
              />
            </div>

            <div>
              <label className="font-bold text-slate-900 block mb-1">
                Phone Passcode
              </label>
              <input
                type="text"
                value={enrollmentPasscode}
                onChange={(e) => setEnrollmentPasscode(e.target.value)}
                className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 font-mono font-extrabold tracking-widest text-slate-900"
              />
            </div>

            <div>
              <label className="font-bold text-slate-900 block mb-1">
                Exchange Days
              </label>
              <input
                type="number"
                min="0"
                value={exchangeDays}
                onChange={(e) => setExchangeDays(e.target.value)}
                placeholder="7"
                className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-500 font-bold text-slate-900"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[56px] bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base shadow-sm border-2 border-amber-500 transition active:scale-[0.98]"
            >
              Save Settings
            </button>
          </form>
        </div>

        {/* Authorized Shop Phones */}
        <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2 pb-3 border-b border-slate-200">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Phones ({activeDeviceCount} / {maxDevices})</span>
              </h3>
              <span
                className={`px-3 py-1 rounded-lg text-sm font-bold ${
                  activeDeviceCount <= maxDevices
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-rose-100 text-rose-900'
                }`}
              >
                {maxDevices - activeDeviceCount} slots left
              </span>
            </div>

            <div className="space-y-2.5">
              {authorizedDevices.map((dev) => {
                const isCurrent = currentDevice?.token === dev.device_token;
                return (
                  <div
                    key={dev.id}
                    className={`p-3.5 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      !dev.is_active
                        ? 'bg-slate-50 border-slate-200 opacity-60'
                        : isCurrent
                        ? 'bg-amber-50 border-amber-400'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-base text-slate-900">
                          {dev.device_name}
                        </span>
                        {isCurrent && (
                          <span className="bg-amber-300 text-slate-950 text-xs font-extrabold px-2 py-0.5 rounded-lg">
                            This phone
                          </span>
                        )}
                        {!dev.is_active && (
                          <span className="bg-rose-100 text-rose-900 text-xs font-bold px-2 py-0.5 rounded-lg">
                            Removed
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-slate-600 font-mono mt-1">
                        {formatKolkataDateTime(dev.enrolled_at)}
                      </div>
                    </div>

                    {dev.is_active && (
                      <button
                        type="button"
                        onClick={() => revokeDevice(dev.id)}
                        className="min-h-[48px] px-4 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-xl font-bold text-base transition shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}

              {authorizedDevices.length === 0 && (
                <div className="py-8 text-center text-slate-600 text-base font-medium">
                  No phones added yet.
                </div>
              )}
            </div>
          </div>

          {currentDevice && (
            <button
              type="button"
              onClick={logoutDevice}
              className="w-full min-h-[48px] px-4 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 rounded-xl font-bold text-base flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              <span>Reset This Phone</span>
            </button>
          )}
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4">
        <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>Backup</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[56px] px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-base font-bold flex items-center justify-center gap-2 transition"
          >
            <Download className="w-5 h-5" />
            <span>Download Backup</span>
          </button>

          <label className="min-h-[56px] px-4 bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 rounded-xl text-base font-bold flex items-center justify-center gap-2 cursor-pointer transition">
            <Upload className="w-5 h-5" />
            <span>Restore Backup</span>
            <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
          </label>
        </div>

        {/* Danger Zone */}
        <div className="p-4 bg-rose-50 rounded-2xl border-2 border-rose-400 space-y-4">
          <div className="flex items-center gap-2 text-rose-950 font-extrabold text-lg">
            <AlertTriangle className="w-6 h-6 text-rose-700 shrink-0" />
            <span>Danger Zone</span>
          </div>

          {/* Clear All Bills (Passcode + Type DELETE) */}
          <div className="p-3.5 bg-white rounded-xl border-2 border-rose-300 space-y-3">
            <div className="font-extrabold text-base text-rose-950 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-700 shrink-0" />
              <span>Clear All Bills</span>
            </div>

            {clearBillsMessage && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-950 font-bold text-base">
                {clearBillsMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="password"
                placeholder="Shop passcode"
                value={clearBillsPasscode}
                onChange={(e) => setClearBillsPasscode(e.target.value)}
                className="min-h-[52px] px-3.5 bg-white border-2 border-rose-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <input
                type="text"
                placeholder="Type DELETE"
                value={clearBillsConfirmText}
                onChange={(e) => setClearBillsConfirmText(e.target.value)}
                className="min-h-[52px] px-3.5 bg-white border-2 border-rose-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <button
              type="button"
              disabled={isClearingBills || clearBillsConfirmText.trim() !== 'DELETE' || !clearBillsPasscode.trim()}
              onClick={async () => {
                const expectedPasscode = settings.enrollment_passcode || 'VCS786';
                if (clearBillsPasscode.trim() !== expectedPasscode) {
                  setClearBillsMessage('Wrong shop passcode');
                  return;
                }
                if (clearBillsConfirmText.trim() !== 'DELETE') {
                  setClearBillsMessage('Type DELETE to confirm');
                  return;
                }
                setIsClearingBills(true);
                const res = await clearAllBillsAndSales();
                setIsClearingBills(false);
                setClearBillsMessage(res.message || 'All bills cleared');
                if (res.success) {
                  setClearBillsPasscode('');
                  setClearBillsConfirmText('');
                }
              }}
              className="w-full min-h-[52px] px-5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50"
            >
              {isClearingBills ? 'Clearing...' : 'Clear All Bills'}
            </button>
          </div>

          {/* Reset All Business Data */}
          <div className="p-3.5 bg-white rounded-xl border-2 border-rose-300 space-y-3">
            <div className="flex items-center gap-2 text-rose-950 font-extrabold text-base">
              <Trash2 className="w-5 h-5 text-rose-700 shrink-0" />
              <span>Reset All Data</span>
            </div>

            {resetMessage && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-950 font-bold text-base">
                {resetMessage}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="password"
                placeholder="Enter passcode"
                value={resetPasscode}
                onChange={(e) => setResetPasscode(e.target.value)}
                className="flex-1 min-h-[52px] px-3.5 bg-white border-2 border-rose-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <button
                type="button"
                disabled={isResetting}
                onClick={async () => {
                  const code = resetPasscode.trim() || 'VCS786';
                  if (code !== (settings.enrollment_passcode || 'VCS786')) {
                    setResetMessage('Invalid shop master passcode. Default is VCS786');
                    return;
                  }
                  setIsResetting(true);
                  const res = await resetAllBusinessData(code);
                  setIsResetting(false);
                  setResetMessage(res.message || 'Store reset completed successfully');
                  setResetPasscode('');
                }}
                className="min-h-[52px] px-5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50"
              >
                {isResetting ? 'Resetting...' : 'Reset Store Data'}
              </button>
            </div>
          </div>
        </div>

        {/* Short Policy Note */}
        <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-300 text-sm text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <p>
            Free Supabase databases pause after 7 days of inactivity. Download a JSON backup regularly.
          </p>
        </div>
      </div>

      <DatabaseConfigModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        onConnected={() => refreshData()}
      />
    </div>
  );
};
