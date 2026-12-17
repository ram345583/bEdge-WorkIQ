import React, { useEffect, useState } from 'react';
import { apiRequest, formatIstDateTime } from '../lib/api';
import type { Employee, TimelineEvent } from '../types/workiq';

interface EmployeeTimelinePageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
}

export const EmployeeTimelinePage: React.FC<EmployeeTimelinePageProps> = ({
  token,
  refreshSignal,
  employees,
}) => {
  const [fromDate, setFromDate] = useState('2026-06-18');
  const [toDate, setToDate] = useState('2026-12-18');
  const [findQuery, setFindQuery] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);

  const loadTimeline = async (empId = selectedEmpId) => {
    if (!empId) {
      setEvents([]);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams({ employeeId: empId });
      if (fromDate) qs.set('from', fromDate);
      if (toDate) qs.set('to', toDate);
      const data = await apiRequest<TimelineEvent[]>(`/api/timeline?${qs.toString()}`, token);
      setEvents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedEmpId) loadTimeline(selectedEmpId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal, selectedEmpId]);

  const handleFindEmployee = () => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return;
    const match = employees.find(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q)
    );
    if (match) {
      setSelectedEmpId(String(match.id));
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      <div className="p-5 flex flex-wrap items-end gap-3 border-b border-[#ecefe6]">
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
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Find employee</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleFindEmployee()}
              placeholder="Name or employee code"
              className="h-10 w-[190px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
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
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="h-10 min-w-[230px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
          >
            <option value="">All employees</option>
            {employees.map((e) => (
              <option key={e.id} value={String(e.id)}>
                {e.name} · {e.employeeCode}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => loadTimeline()}
          className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
        >
          Apply filters
        </button>
      </div>

      {!selectedEmpId ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">
          Select an employee to view timeline events.
        </div>
      ) : loading ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">Loading timeline events...</div>
      ) : events.length === 0 ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">
          No recorded timeline events in this period.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-5">Event</th>
                <th className="py-3 px-5">Device</th>
                <th className="py-3 px-5">Details</th>
                <th className="py-3 px-5">Source timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-5 font-bold text-[#152215]">{ev.eventType}</td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{ev.deviceName || '—'}</td>
                  <td className="py-3 px-5 text-[#526052]">{ev.details || '—'}</td>
                  <td className="py-3 px-5 text-[#2c3a2c] tabular-nums">
                    {formatIstDateTime(ev.eventTime)}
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
