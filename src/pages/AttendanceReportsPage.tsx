import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, downloadCsv, formatDurationMinutes, formatIstDateTime } from '../lib/api';
import { Modal } from '../components/Modal';
import type { AttendanceShift, Department, Employee, ShiftBreak } from '../types/workiq';

interface AttendanceReportsPageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
  departments: Department[];
}

export const AttendanceReportsPage: React.FC<AttendanceReportsPageProps> = ({
  token,
  refreshSignal,
  employees,
  departments,
}) => {
  const [subTab, setSubTab] = useState<'attendance' | 'summary'>('attendance');
  const [fromDate, setFromDate] = useState('2026-12-12');
  const [toDate, setToDate] = useState('2026-12-18');
  const [findQuery, setFindQuery] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [shifts, setShifts] = useState<AttendanceShift[]>([]);
  const [loading, setLoading] = useState(true);

  const [breakModalShift, setBreakModalShift] = useState<AttendanceShift | null>(null);
  const [shiftBreaks, setShiftBreaks] = useState<ShiftBreak[]>([]);
  const [loadingBreaks, setLoadingBreaks] = useState(false);

  const buildQuery = () => {
    const qs = new URLSearchParams();
    if (fromDate) qs.set('from', fromDate);
    if (toDate) qs.set('to', toDate);
    if (employeeId) qs.set('employeeId', employeeId);
    if (departmentId) qs.set('departmentId', departmentId);
    return qs.toString();
  };

  const loadShifts = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<AttendanceShift[]>(`/api/attendance?${buildQuery()}`, token);
      setShifts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShifts();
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

  const openBreaksModal = async (shift: AttendanceShift) => {
    setBreakModalShift(shift);
    setLoadingBreaks(true);
    try {
      const items = await apiRequest<ShiftBreak[]>(`/api/attendance/${shift.id}/breaks`, token);
      setShiftBreaks(items);
    } finally {
      setLoadingBreaks(false);
    }
  };

  const sessionSummary = useMemo(() => {
    const map = new Map<
      number,
      {
        employeeId: number;
        employeeName: string;
        employeeCode: string;
        departmentName: string;
        shiftCount: number;
        grossMinutes: number;
        breakMinutes: number;
        netMinutes: number;
        overrunMinutes: number;
        awayMinutes: number;
      }
    >();
    for (const s of shifts) {
      const cur = map.get(s.employeeId) || {
        employeeId: s.employeeId,
        employeeName: s.employeeName,
        employeeCode: s.employeeCode,
        departmentName: s.departmentName,
        shiftCount: 0,
        grossMinutes: 0,
        breakMinutes: 0,
        netMinutes: 0,
        overrunMinutes: 0,
        awayMinutes: 0,
      };
      cur.shiftCount += 1;
      cur.grossMinutes += s.grossMinutes;
      cur.breakMinutes += s.breakMinutes;
      cur.netMinutes += s.netMinutes;
      cur.overrunMinutes += s.breakOverrunMinutes;
      cur.awayMinutes += s.awayMinutes;
      map.set(s.employeeId, cur);
    }
    return Array.from(map.values());
  }, [shifts]);

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      {/* Sub-tabs */}
      <div className="px-5 pt-3 border-b border-[#ecefe6] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab('attendance')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'attendance'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
          }`}
        >
          Attendance
        </button>
        <button
          type="button"
          onClick={() => setSubTab('summary')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'summary'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
          }`}
        >
          Session summary
        </button>
      </div>

      {/* Filter Bar */}
      <div className="p-5 space-y-3 border-b border-[#ecefe6]">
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
            <label className="block text-[12px] font-semibold text-[#233223] mb-1">Find employee</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFindEmployee()}
                placeholder="Name or employee code"
                className="h-10 w-[180px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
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
          <button
            type="button"
            onClick={loadShifts}
            className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Run report
          </button>
          <button
            type="button"
            onClick={() => downloadCsv(`/api/attendance/export?${buildQuery()}`, 'workiq-attendance.csv', token)}
            className="h-10 px-4 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        <div className="text-[12px] text-[#5e6b5e] tabular-nums">
          {fromDate || 'All'} to {toDate || 'All'} · Asia/Kolkata
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {subTab === 'attendance' ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Start (IST)</th>
                <th className="py-3 px-4">End (IST)</th>
                <th className="py-3 px-4">Gross</th>
                <th className="py-3 px-4">Break</th>
                <th className="py-3 px-4">Net</th>
                <th className="py-3 px-4">Policy</th>
                <th className="py-3 px-4">Break overrun</th>
                <th className="py-3 px-4">Away time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-[#5e6b5e]">
                    Loading attendance shifts...
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-[#5e6b5e]">
                    No shifts found for the selected filters.
                  </td>
                </tr>
              ) : (
                shifts.map((s) => (
                  <tr key={s.id} className="hover:bg-[#fafbf7]">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#152215]">{s.employeeName}</div>
                      <div className="text-[11px] text-[#667466] tabular-nums">{s.employeeCode}</div>
                    </td>
                    <td className="py-3 px-4 text-[#2c3a2c] tabular-nums whitespace-nowrap">
                      {formatIstDateTime(s.startTime)}
                    </td>
                    <td className="py-3 px-4 text-[#2c3a2c] tabular-nums whitespace-nowrap">
                      {formatIstDateTime(s.endTime)}
                    </td>
                    <td className="py-3 px-4 text-[#2c3a2c] tabular-nums whitespace-nowrap">
                      {formatDurationMinutes(s.grossMinutes)}
                    </td>
                    <td className="py-3 px-4 text-[#2c3a2c] tabular-nums whitespace-nowrap">
                      {formatDurationMinutes(s.breakMinutes)}
                    </td>
                    <td className="py-3 px-4 text-[#2c3a2c] tabular-nums whitespace-nowrap">
                      {formatDurationMinutes(s.netMinutes)}
                    </td>
                    <td className="py-3 px-4 text-[#2c3a2c] whitespace-nowrap">{s.policyName}</td>
                    <td className="py-3 px-4 text-[#2c3a2c] tabular-nums whitespace-nowrap">
                      {formatDurationMinutes(s.breakOverrunMinutes)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-[#2c3a2c] tabular-nums">
                        {formatDurationMinutes(s.awayMinutes)}
                      </div>
                      <div className="text-[11px] text-[#667466] tabular-nums">
                        {formatDurationMinutes(s.approvedAwayMinutes)} approved
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          s.status === 'Completed'
                            ? 'bg-[#e5f1dc] text-[#2c5e21]'
                            : 'bg-[#fef3c7] text-[#92580a]'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => openBreaksModal(s)}
                        className="px-3 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] whitespace-nowrap cursor-pointer"
                      >
                        View breaks
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Shifts</th>
                <th className="py-3 px-5">Total Gross</th>
                <th className="py-3 px-5">Total Break</th>
                <th className="py-3 px-5">Total Net</th>
                <th className="py-3 px-5">Break Overrun</th>
                <th className="py-3 px-5">Away Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {sessionSummary.map((row) => (
                <tr key={row.employeeId} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-5">
                    <div className="font-bold text-[#152215]">{row.employeeName}</div>
                    <div className="text-[11px] text-[#667466] tabular-nums">{row.employeeCode}</div>
                  </td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{row.departmentName}</td>
                  <td className="py-3 px-5 font-semibold tabular-nums">{row.shiftCount}</td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(row.grossMinutes)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(row.breakMinutes)}</td>
                  <td className="py-3 px-5 font-semibold tabular-nums">{formatDurationMinutes(row.netMinutes)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(row.overrunMinutes)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(row.awayMinutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {breakModalShift && (
        <Modal
          title={`Breaks · ${breakModalShift.employeeName}`}
          onClose={() => setBreakModalShift(null)}
        >
          <p className="text-xs text-[#5c6a5c] mb-4 tabular-nums">
            Shift {formatIstDateTime(breakModalShift.startTime)} to{' '}
            {formatIstDateTime(breakModalShift.endTime)}
          </p>
          {loadingBreaks ? (
            <div className="py-6 text-center text-sm text-[#5c6a5c]">Loading break intervals...</div>
          ) : shiftBreaks.length === 0 ? (
            <div className="py-6 text-center text-sm text-[#5c6a5c]">
              No break intervals recorded for this shift.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[#485648]">
                  <th className="py-2 px-3">Break start</th>
                  <th className="py-2 px-3">Break end</th>
                  <th className="py-2 px-3">Duration</th>
                  <th className="py-2 px-3">Overrun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1e8]">
                {shiftBreaks.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 px-3 tabular-nums">{formatIstDateTime(b.breakStart)}</td>
                    <td className="py-2 px-3 tabular-nums">{formatIstDateTime(b.breakEnd)}</td>
                    <td className="py-2 px-3 tabular-nums">{formatDurationMinutes(b.durationMinutes)}</td>
                    <td className="py-2 px-3 tabular-nums">{formatDurationMinutes(b.overrunMinutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal>
      )}
    </div>
  );
};
