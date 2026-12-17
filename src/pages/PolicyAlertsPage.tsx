import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, formatIstDateTime, triggerClientCsvDownload } from '../lib/api';
import type { Department, Employee, PolicyAlert } from '../types/workiq';

interface PolicyAlertsPageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
  departments: Department[];
}

export const PolicyAlertsPage: React.FC<PolicyAlertsPageProps> = ({
  token,
  refreshSignal,
  employees,
  departments,
}) => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [findQuery, setFindQuery] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [status, setStatus] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [alerts, setAlerts] = useState<PolicyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (departmentId) qs.set('departmentId', departmentId);
      if (employeeId) qs.set('employeeId', employeeId);
      if (status) qs.set('status', status);
      const data = await apiRequest<{ enabled: boolean; items: PolicyAlert[] }>(
        `/api/alerts?${qs.toString()}`,
        token
      );
      setEnabled(data.enabled);
      setAlerts(data.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

  const handleFindEmployee = () => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return;
    const match = employees.find(
      (e) => e.name.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q)
    );
    if (match) setEmployeeId(String(match.id));
  };

  const updateAlertStatus = async (id: number, nextStatus: string) => {
    await apiRequest(`/api/alerts/${id}`, token, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAlerts();
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      <div className="p-5 flex flex-wrap items-end gap-2.5 border-b border-[#ecefe6]">
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">From (IST)</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] text-[#152215]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">To (IST)</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] text-[#152215]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Department</label>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="h-10 min-w-[160px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Find employee</label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleFindEmployee()}
              placeholder="Name or employee code"
              className="h-10 w-[165px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
            />
            <button
              type="button"
              onClick={handleFindEmployee}
              className="h-10 px-3.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] cursor-pointer"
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
            className="h-10 min-w-[190px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
          >
            <option value="">All employees</option>
            {employees.map((e) => (
              <option key={e.id} value={String(e.id)}>
                {e.name} · {e.employeeCode}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 min-w-[150px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
          >
            <option value="">All statuses</option>
            <option value="open">open</option>
            <option value="acknowledged">acknowledged</option>
            <option value="dismissed">dismissed</option>
            <option value="resolved">resolved</option>
          </select>
        </div>
        <button
          type="button"
          onClick={loadAlerts}
          className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
        >
          Apply filters
        </button>
      </div>

      <div className="px-5 pt-4 flex justify-end">
        <button
          type="button"
          disabled={!enabled || alerts.length === 0}
          onClick={() =>
            triggerClientCsvDownload(
              'workiq-policy-alerts.csv',
              ['Employee', 'Department', 'Rule', 'Message', 'Minutes', 'Status', 'Triggered (IST)'],
              alerts.map((a) => [
                a.employeeName,
                a.departmentName,
                a.ruleKey,
                a.alertMessage,
                a.nonWorkMinutes,
                a.status,
                a.triggeredAt,
              ])
            )
          }
          className="h-9 px-3.5 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-bold text-[#152215] inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">Loading policy alerts...</div>
      ) : !enabled || alerts.length === 0 ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">
          No policy alerts in this period.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-5">Rule &amp; Detail</th>
                <th className="py-3 px-5">Triggered (IST)</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {alerts.map((a) => (
                <tr key={a.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-5">
                    <div className="font-bold text-[#152215]">{a.employeeName}</div>
                    <div className="text-[11px] text-[#667466]">{a.departmentName}</div>
                  </td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{a.alertMessage}</td>
                  <td className="py-3 px-5 tabular-nums">{formatIstDateTime(a.triggeredAt)}</td>
                  <td className="py-3 px-5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#fbf2cf] text-[#845c10]">
                      {a.status}
                    </span>
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateAlertStatus(a.id, 'acknowledged')}
                        className="px-2.5 py-1 rounded-md border border-[#d6ddd0] text-xs font-bold hover:bg-[#f7f9f3] cursor-pointer"
                      >
                        Acknowledge
                      </button>
                      <button
                        type="button"
                        onClick={() => updateAlertStatus(a.id, 'resolved')}
                        className="px-2.5 py-1 rounded-md border border-[#d6ddd0] text-xs font-bold hover:bg-[#f7f9f3] cursor-pointer"
                      >
                        Resolve
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
