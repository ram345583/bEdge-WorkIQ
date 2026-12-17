import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AuthUser, WorkspaceSettings } from '../types/workiq';

interface SettingsPageProps {
  token: string;
  user: AuthUser;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ token, user }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [settings, setSettings] = useState<WorkspaceSettings>({
    activityCollectionEnabled: false,
    policyMonitoringEnabled: false,
    timezone: 'Asia/Kolkata',
  });

  useEffect(() => {
    apiRequest<WorkspaceSettings>('/api/settings', token)
      .then(setSettings)
      .catch(() => {});
  }, [token]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    setSavingPw(true);
    try {
      await apiRequest('/api/auth/change-password', token, {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMessage({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err) {
      setPwMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password',
      });
    } finally {
      setSavingPw(false);
    }
  };

  const toggleSetting = async (
    key: 'activityCollectionEnabled' | 'policyMonitoringEnabled',
    nextVal: boolean
  ) => {
    const updated = { ...settings, [key]: nextVal };
    setSettings(updated);
    await apiRequest('/api/settings', token, {
      method: 'PUT',
      body: JSON.stringify({ [key]: nextVal }),
    });
  };

  return (
    <div className="space-y-5 max-w-[600px]">
      <div className="bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)] space-y-5">
        <div>
          <h2 className="text-[16px] font-bold text-[#152215] mb-3">Account</h2>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1.5">
            Work email
          </label>
          <div className="h-11 px-3.5 rounded-lg bg-[#eff1e9] border border-[#e0e4d8] flex items-center text-sm font-bold text-[#152215]">
            {user.email}
          </div>
          <div className="text-xs text-[#5e6b5e] mt-2">{user.role}</div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-3.5 pt-1">
          <h2 className="text-[16px] font-bold text-[#152215]">Change password</h2>

          {pwMessage && (
            <div
              className={`rounded-lg px-3.5 py-2 text-xs font-medium border ${
                pwMessage.type === 'ok'
                  ? 'bg-[#eef4e7] border-[#cfe0c0] text-[#2c5e21]'
                  : 'bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]'
              }`}
            >
              {pwMessage.text}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-[#233223] mb-1.5">
              Current password
            </label>
            <div className="flex items-center gap-2">
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="flex-1 h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
              <button
                type="button"
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                onClick={() => setShowCurrent((p) => !p)}
                className="w-11 h-11 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] flex items-center justify-center text-[#364436] cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#233223] mb-1.5">
              New password
            </label>
            <input
              type={showCurrent ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
            />
          </div>

          <button
            type="submit"
            disabled={savingPw}
            className="h-10 px-5 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{savingPw ? 'Updating...' : 'Change password'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Monitoring & Collection Preferences */}
      <div className="bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)] space-y-4">
        <h2 className="text-[16px] font-bold text-[#152215]">Monitoring &amp; collection</h2>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-[13px] font-semibold text-[#152215]">
              Application &amp; website activity collection
            </div>
            <div className="text-xs text-[#5e6b5e]">
              Enables Activity and Non-Work Activity reporting across enrolled devices.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.activityCollectionEnabled}
            onChange={(e) => toggleSetting('activityCollectionEnabled', e.target.checked)}
            className="w-5 h-5 accent-[#3d6329]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-2 border-t border-[#eef1e8]">
          <div>
            <div className="text-[13px] font-semibold text-[#152215]">
              Policy alert monitoring
            </div>
            <div className="text-xs text-[#5e6b5e]">
              Triggers alerts when non-work thresholds are exceeded during active shifts.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.policyMonitoringEnabled}
            onChange={(e) => toggleSetting('policyMonitoringEnabled', e.target.checked)}
            className="w-5 h-5 accent-[#3d6329]"
          />
        </label>
      </div>
    </div>
  );
};
