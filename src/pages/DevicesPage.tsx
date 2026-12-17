import React, { useEffect, useState } from 'react';
import { apiRequest, formatIstDateTime } from '../lib/api';
import type { DeviceItem, Employee } from '../types/workiq';

interface DevicesPageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
  onDataChanged: () => void;
}

export const DevicesPage: React.FC<DevicesPageProps> = ({
  token,
  refreshSignal,
  employees,
  onDataChanged,
}) => {
  const [findQuery, setFindQuery] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [pairingNotice, setPairingNotice] = useState<{ code: string; deviceName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDevices = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<DeviceItem[]>('/api/devices', token);
      setDevices(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

  const handleFindEmployee = () => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return;
    const match = employees.find(
      (e) => e.name.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q)
    );
    if (match) {
      setEmployeeId(String(match.id));
      if (!deviceName) setDeviceName(`${match.name.split(' ')[0]} - PC`);
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPairingNotice(null);
    if (!employeeId || !deviceName.trim()) {
      setError('Select an employee and enter a device name.');
      return;
    }
    try {
      const created = await apiRequest<{ pairingCode: string; deviceName: string }>(
        '/api/devices/enroll',
        token,
        {
          method: 'POST',
          body: JSON.stringify({ employeeId: Number(employeeId), deviceName: deviceName.trim() }),
        }
      );
      setPairingNotice({ code: created.pairingCode, deviceName: created.deviceName });
      setDeviceName('');
      await loadDevices();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate pairing code');
    }
  };

  const handleRevoke = async (id: number) => {
    await apiRequest(`/api/devices/${id}/revoke`, token, { method: 'POST' });
    await loadDevices();
    onDataChanged();
  };

  return (
    <div className="space-y-5">
      {/* Enroll a device card */}
      <div className="bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
        <h2 className="text-[16px] font-bold text-[#152215] mb-4">Enroll a device</h2>
        <form onSubmit={handleEnroll} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#233223] mb-1">Find employee</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleFindEmployee();
                  }
                }}
                placeholder="Name or employee code"
                className="h-10 w-[195px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
              />
              <button
                type="button"
                onClick={handleFindEmployee}
                className="h-10 px-4 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] cursor-pointer"
              >
                Find
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#233223] mb-1">Employee</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="h-10 min-w-[230px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e.id} value={String(e.id)}>
                  {e.name} · {e.employeeCode}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#233223] mb-1">Device name</label>
            <input
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="e.g. Yash - PC"
              className="h-10 w-[190px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
            />
          </div>

          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Generate pairing code
          </button>
        </form>

        {error && (
          <div className="mt-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2 text-xs font-medium text-[#b91c1c]">
            {error}
          </div>
        )}
        {pairingNotice && (
          <div className="mt-3 rounded-lg bg-[#eef4e7] border border-[#cfe0c0] px-4 py-2.5 text-xs text-[#1f3b18] flex items-center justify-between gap-4">
            <span>
              Pairing code issued for <strong>{pairingNotice.deviceName}</strong>:{' '}
              <span className="font-mono-tabular font-bold text-sm ml-1">{pairingNotice.code}</span>
            </span>
          </div>
        )}
      </div>

      {/* Registered devices card */}
      <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
        <div className="px-6 py-4">
          <h2 className="text-[16px] font-bold text-[#152215]">Registered devices</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-y border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-6">Device</th>
                <th className="py-3 px-6">Employee</th>
                <th className="py-3 px-6">Check-in</th>
                <th className="py-3 px-6">Last heartbeat (IST)</th>
                <th className="py-3 px-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5e6b5e]">
                    Loading registered devices...
                  </td>
                </tr>
              ) : devices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5e6b5e]">
                    No registered devices found.
                  </td>
                </tr>
              ) : (
                devices.map((d) => (
                  <tr key={d.id} className="hover:bg-[#fafbf7]">
                    <td className="py-3 px-6 font-medium text-[#152215]">{d.deviceName}</td>
                    <td className="py-3 px-6 text-[#2c3a2c]">{d.employeeName}</td>
                    <td className="py-3 px-6">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          d.checkInStatus === 'Recent'
                            ? 'bg-[#e5f1dc] text-[#2c5e21]'
                            : 'bg-[#fbf2cf] text-[#845c10]'
                        }`}
                      >
                        {d.checkInStatus}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-[#2c3a2c] tabular-nums">
                      {formatIstDateTime(d.lastHeartbeat)}
                    </td>
                    <td className="py-3 px-6">
                      <button
                        type="button"
                        onClick={() => handleRevoke(d.id)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] cursor-pointer"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
