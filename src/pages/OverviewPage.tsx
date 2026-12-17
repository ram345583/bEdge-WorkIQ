import React, { useEffect, useState } from 'react';
import { Users, Activity, Coffee, Clock, ArrowRight, Monitor, CalendarDays } from 'lucide-react';
import { apiRequest, formatIstDateTime } from '../lib/api';
import type { Department, NavPage, OverviewData } from '../types/workiq';

interface OverviewPageProps {
  token: string;
  refreshSignal: number;
  departments: Department[];
  onNavigate: (page: NavPage) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  token,
  refreshSignal,
  departments,
  onNavigate,
}) => {
  const [data, setData] = useState<OverviewData | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOverview = async (f = fromDate, t = toDate, d = departmentId) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (f) qs.set('from', f);
      if (t) qs.set('to', t);
      if (d) qs.set('departmentId', d);
      const res = await apiRequest<OverviewData>(`/api/overview?${qs.toString()}`, token);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

  const total = data?.totalEmployees ?? 0;
  const working = data?.working ?? 0;
  const onBreak = data?.onBreak ?? 0;
  const offShift = data?.offShift ?? 0;

  // Donut geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const workingDash = total > 0 ? (working / total) * circumference : 0;
  const breakDash = total > 0 ? (onBreak / total) * circumference : 0;
  const offDash = total > 0 ? (offShift / total) * circumference : 0;

  const maxTrend = Math.max(
    1,
    ...(data?.trend.map((pt) => pt.closedShifts + pt.openShifts) ?? [1])
  );

  return (
    <div className="space-y-5">
      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#e4e8dc] p-5 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <div className="w-9 h-9 rounded-lg bg-[#eef4e7] text-[#3f642c] flex items-center justify-center mb-3.5">
            <Users className="w-[18px] h-[18px]" />
          </div>
          <div className="text-[13px] font-medium text-[#526052]">Total employees</div>
          <div className="text-[28px] font-bold text-[#152215] mt-1 tabular-nums leading-none">
            {loading && !data ? '—' : total}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e4e8dc] p-5 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <div className="w-9 h-9 rounded-lg bg-[#eef4e7] text-[#3f642c] flex items-center justify-center mb-3.5">
            <Activity className="w-[18px] h-[18px]" />
          </div>
          <div className="text-[13px] font-medium text-[#526052]">Working</div>
          <div className="text-[28px] font-bold text-[#152215] mt-1 tabular-nums leading-none">
            {loading && !data ? '—' : working}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e4e8dc] p-5 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <div className="w-9 h-9 rounded-lg bg-[#eef4e7] text-[#3f642c] flex items-center justify-center mb-3.5">
            <Coffee className="w-[18px] h-[18px]" />
          </div>
          <div className="text-[13px] font-medium text-[#526052]">On break</div>
          <div className="text-[28px] font-bold text-[#152215] mt-1 tabular-nums leading-none">
            {loading && !data ? '—' : onBreak}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e4e8dc] p-5 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <div className="w-9 h-9 rounded-lg bg-[#eef4e7] text-[#3f642c] flex items-center justify-center mb-3.5">
            <Clock className="w-[18px] h-[18px]" />
          </div>
          <div className="text-[13px] font-medium text-[#526052]">Off shift</div>
          <div className="text-[28px] font-bold text-[#152215] mt-1 tabular-nums leading-none">
            {loading && !data ? '—' : offShift}
          </div>
        </div>
      </div>

      {/* Middle 2-col row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <h2 className="text-[16px] font-bold text-[#152215]">Recorded shift states</h2>
          <p className="text-[13px] text-[#5e6b5e] mt-0.5 tabular-nums">
            Active employee accounts · updated {formatIstDateTime(data?.updatedAt || '2026-12-18 00:28:00')}
          </p>

          <div className="mt-5 flex flex-col sm:flex-row items-center gap-8">
            <div className="relative w-[136px] h-[136px] shrink-0">
              <svg viewBox="0 0 136 136" className="w-full h-full -rotate-90">
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke="#e3e7dc"
                  strokeWidth="16"
                />
                {offDash > 0 && (
                  <circle
                    cx="68"
                    cy="68"
                    r={radius}
                    fill="none"
                    stroke="#dfe3d8"
                    strokeWidth="16"
                    strokeDasharray={`${offDash} ${circumference}`}
                    strokeDashoffset={-(workingDash + breakDash)}
                  />
                )}
                {breakDash > 0 && (
                  <circle
                    cx="68"
                    cy="68"
                    r={radius}
                    fill="none"
                    stroke="#edd12c"
                    strokeWidth="16"
                    strokeDasharray={`${breakDash} ${circumference}`}
                    strokeDashoffset={-workingDash}
                  />
                )}
                {workingDash > 0 && (
                  <circle
                    cx="68"
                    cy="68"
                    r={radius}
                    fill="none"
                    stroke="#456a2f"
                    strokeWidth="16"
                    strokeDasharray={`${workingDash} ${circumference}`}
                    strokeDashoffset={0}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-[#152215] tabular-nums leading-none">
                  {total}
                </span>
                <span className="text-[11px] text-[#5c6a5c] mt-1">Active accounts</span>
              </div>
            </div>

            <div className="flex-1 w-full max-w-[300px] space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2.5 text-[#2d3b2d]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#456a2f]" />
                  Working
                </span>
                <span className="font-bold text-[#152215] tabular-nums">{working}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2.5 text-[#2d3b2d]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#edd12c]" />
                  On break
                </span>
                <span className="font-bold text-[#152215] tabular-nums">{onBreak}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2.5 text-[#2d3b2d]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#d9dfd2]" />
                  Off shift
                </span>
                <span className="font-bold text-[#152215] tabular-nums">{offShift}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <h2 className="text-[16px] font-bold text-[#152215] mb-4">Quick actions</h2>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('live-workforce')}
              className="w-full px-4 py-3 rounded-xl border border-[#e3e7dc] hover:bg-[#f8faf4] flex items-center justify-between text-[13px] font-semibold text-[#182618] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-[#4c5b4c]" />
                Live Workforce
              </span>
              <ArrowRight className="w-4 h-4 text-[#4c5b4c]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('attendance-reports')}
              className="w-full px-4 py-3 rounded-xl border border-[#e3e7dc] hover:bg-[#f8faf4] flex items-center justify-between text-[13px] font-semibold text-[#182618] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <CalendarDays className="w-4 h-4 text-[#4c5b4c]" />
                Attendance &amp; Reports
              </span>
              <ArrowRight className="w-4 h-4 text-[#4c5b4c]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('devices')}
              className="w-full px-4 py-3 rounded-xl border border-[#e3e7dc] hover:bg-[#f8faf4] flex items-center justify-between text-[13px] font-semibold text-[#182618] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Monitor className="w-4 h-4 text-[#4c5b4c]" />
                Devices
              </span>
              <ArrowRight className="w-4 h-4 text-[#4c5b4c]" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Attendance Trend Card */}
      <div className="bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
        <div>
          <h2 className="text-[16px] font-bold text-[#152215]">Attendance trend</h2>
          <p className="text-[13px] text-[#5e6b5e] mt-0.5">Shifts grouped by local start date</p>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3 pb-5 border-b border-[#ecefe6]">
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
              className="h-10 px-3 min-w-[180px] rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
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
            onClick={() => loadOverview(fromDate, toDate, departmentId)}
            className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Apply filters
          </button>
        </div>

        <div className="pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <div className="h-[140px] flex items-end gap-8 px-3">
              {(data?.trend ?? []).map((pt) => {
                const totalPt = pt.closedShifts + pt.openShifts;
                const barHeight = Math.max(10, Math.round((totalPt / maxTrend) * 102));
                const closedHeight = totalPt > 0 ? Math.round((pt.closedShifts / totalPt) * barHeight) : 0;
                const openHeight = Math.max(0, barHeight - closedHeight);
                return (
                  <div key={pt.fullDate} className="flex flex-col items-center">
                    <span className="text-[11px] font-bold text-[#233223] mb-1 tabular-nums">
                      {totalPt}
                    </span>
                    <div className="w-10 rounded-t-md overflow-hidden flex flex-col justify-end bg-[#f1f3ec]">
                      {openHeight > 0 && (
                        <div style={{ height: `${openHeight}px` }} className="w-full bg-[#e3e7dc]" />
                      )}
                      {closedHeight > 0 && (
                        <div style={{ height: `${closedHeight}px` }} className="w-full bg-[#527538]" />
                      )}
                    </div>
                    <span className="text-[11px] text-[#5e6b5e] mt-1.5 tabular-nums">
                      {pt.dayLabel}
                    </span>
                  </div>
                );
              })}
              {(data?.trend ?? []).length === 0 && (
                <div className="text-sm text-[#6b786b] py-8">No shifts recorded in the selected filter range.</div>
              )}
            </div>

            <div className="flex items-center gap-4 mt-4 text-xs text-[#4b594b]">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#527538]" />
                Closed shifts
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e3e7dc]" />
                Open shifts
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#ecefe6] lg:pl-6">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#152215]">Recent alerts</h3>
              <button
                type="button"
                onClick={() => onNavigate('policy-alerts')}
                className="text-xs font-bold text-[#233223] hover:underline cursor-pointer"
              >
                View alerts
              </button>
            </div>
            {(data?.recentAlerts ?? []).length === 0 ? (
              <div className="h-[110px] flex items-center justify-center text-[13px] text-[#5c6a5c]">
                No alerts recorded.
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {data!.recentAlerts.map((a) => (
                  <li
                    key={a.id}
                    className="text-xs border border-[#e8ece0] rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-[#152215]">{a.employeeName}</span>
                      <span className="text-[#5c6a5c]"> · {a.message}</span>
                    </div>
                    <span className="text-[#3f642c] font-semibold capitalize">{a.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
