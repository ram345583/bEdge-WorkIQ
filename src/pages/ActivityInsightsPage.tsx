import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, formatDurationMinutes, formatIstDateTime, triggerClientCsvDownload } from '../lib/api';
import type { ActivityItem, Department, Employee } from '../types/workiq';

interface ActivityInsightsPageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
  departments: Department[];
  mode: 'activity' | 'non-work';
}

export const ActivityInsightsPage: React.FC<ActivityInsightsPageProps> = ({
  token,
  refreshSignal,
  employees,
  departments,
  mode,
}) => {
  const [subTab, setSubTab] = useState<'Application' | 'Website'>('Application');
  const [fromDate, setFromDate] = useState('2026-03-04');
  const [toDate, setToDate] = useState('2026-12-18');
  const [departmentId, setDepartmentId] = useState('');
  const [findQuery, setFindQuery] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [searchActivity, setSearchActivity] = useState('');
  const [category, setCategory] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (mode === 'activity') qs.set('type', subTab);
      if (departmentId) qs.set('departmentId', departmentId);
      if (employeeId) qs.set('employeeId', employeeId);
      if (searchActivity.trim()) qs.set('search', searchActivity.trim());
      if (mode === 'activity' && category) qs.set('category', category);

      const endpoint = mode === 'activity' ? '/api/activity' : '/api/non-work';
      const data = await apiRequest<{ enabled: boolean; items: ActivityItem[] }>(
        `${endpoint}?${qs.toString()}`,
        token
      );
      setEnabled(data.enabled);
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal, subTab, mode]);

  const handleFindEmployee = () => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return;
    const match = employees.find(
      (e) => e.name.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q)
    );
    if (match) setEmployeeId(String(match.id));
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      {mode === 'activity' && (
        <div className="px-5 pt-3 border-b border-[#ecefe6] flex items-center gap-6">
          <button
            type="button"
            onClick={() => setSubTab('Application')}
            className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
              subTab === 'Application'
                ? 'border-[#3d6329] text-[#152215]'
                : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
            }`}
          >
            Applications
          </button>
          <button
            type="button"
            onClick={() => setSubTab('Website')}
            className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
              subTab === 'Website'
                ? 'border-[#3d6329] text-[#152215]'
                : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
            }`}
          >
            Websites
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="p-5 border-b border-[#ecefe6] space-y-3">
        <div className="flex flex-wrap items-end gap-2.5">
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
                className="h-10 w-[160px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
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
              className="h-10 min-w-[180px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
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
            <label className="block text-[12px] font-semibold text-[#233223] mb-1">Search activity</label>
            <input
              type="text"
              value={searchActivity}
              onChange={(e) => setSearchActivity(e.target.value)}
              className="h-10 w-[160px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
            />
          </div>
          {mode === 'activity' && (
            <div>
              <label className="block text-[12px] font-semibold text-[#233223] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 min-w-[150px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
              >
                <option value="">All categories</option>
                <option value="Work">Work</option>
                <option value="Neutral">Neutral</option>
                <option value="Non-work">Non-work</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={loadData}
            className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Apply filters
          </button>
        </div>
      </div>

      <div className="px-5 pt-4 flex justify-end">
        <button
          type="button"
          disabled={!enabled || items.length === 0}
          onClick={() =>
            triggerClientCsvDownload(
              mode === 'activity' ? 'workiq-activity.csv' : 'workiq-non-work-activity.csv',
              ['Employee', 'Department', 'Type', 'Activity', 'Category', 'Duration (m)', 'Recorded (IST)'],
              items.map((i) => [
                i.employeeName,
                i.departmentName,
                i.activityType,
                i.activityName,
                i.category,
                i.durationMinutes,
                i.recordedAt,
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
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">Loading activity...</div>
      ) : !enabled ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">
          Activity collection has not been enabled.
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">
          No activity records match the selected filters.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Activity</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Duration</th>
                <th className="py-3 px-5">Recorded (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-5">
                    <div className="font-bold text-[#152215]">{item.employeeName}</div>
                    <div className="text-[11px] text-[#667466] tabular-nums">{item.employeeCode}</div>
                  </td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{item.departmentName}</td>
                  <td className="py-3 px-5 font-semibold text-[#152215]">{item.activityName}</td>
                  <td className="py-3 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.category === 'Work'
                          ? 'bg-[#e5f1dc] text-[#2c5e21]'
                          : item.category === 'Non-work'
                          ? 'bg-[#fee2e2] text-[#b91c1c]'
                          : 'bg-[#eff1eb] text-[#4c5a4c]'
                      }`}
                    >
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(item.durationMinutes)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatIstDateTime(item.recordedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
