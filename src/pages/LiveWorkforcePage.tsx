import React, { useEffect, useState } from 'react';
import { apiRequest, formatIstDateTime } from '../lib/api';
import type { Department, Employee } from '../types/workiq';

interface LiveWorkforcePageProps {
  token: string;
  refreshSignal: number;
  departments: Department[];
}

export const LiveWorkforcePage: React.FC<LiveWorkforcePageProps> = ({
  token,
  refreshSignal,
  departments,
}) => {
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [shiftStatus, setShiftStatus] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const loadEmployees = async (qVal = search, deptVal = departmentId, statusVal = shiftStatus) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ accountStatus: 'Active' });
      if (qVal.trim()) qs.set('q', qVal.trim());
      if (deptVal) qs.set('departmentId', deptVal);
      if (statusVal) qs.set('shiftStatus', statusVal);
      const data = await apiRequest<Employee[]>(`/api/employees?${qs.toString()}`, token);
      setEmployees(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal, departmentId, shiftStatus]);

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      {/* Filter bar */}
      <div className="p-5 flex flex-wrap items-end gap-3 border-b border-[#ecefe6]">
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Search</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadEmployees()}
              placeholder="Name or employee code"
              className="h-10 w-[200px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215] placeholder:text-[#7c887c]"
            />
            <button
              type="button"
              onClick={() => loadEmployees()}
              className="h-10 px-4 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Department</label>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="h-10 min-w-[180px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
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
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Status</label>
          <select
            value={shiftStatus}
            onChange={(e) => setShiftStatus(e.target.value)}
            className="h-10 min-w-[170px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
          >
            <option value="">All statuses</option>
            <option value="Working">Working</option>
            <option value="On break">On break</option>
            <option value="Off shift">Off shift</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
              <th className="py-3 px-5">Employee</th>
              <th className="py-3 px-5">Department</th>
              <th className="py-3 px-5">Shift status</th>
              <th className="py-3 px-5">Device check-in</th>
              <th className="py-3 px-5">Shift start (IST)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1e8] text-[13px]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#5e6b5e]">
                  Loading live workforce...
                </td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#5e6b5e]">
                  No employees match the current filters.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-[#fafbf7] transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-bold text-[#152215]">{emp.name}</div>
                    <div className="text-[11px] text-[#667466] tabular-nums">
                      {emp.employeeCode} · ID {emp.id}
                    </div>
                  </td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{emp.departmentName}</td>
                  <td className="py-3 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        emp.shiftStatus === 'Working'
                          ? 'bg-[#e5f1dc] text-[#2c5e21]'
                          : emp.shiftStatus === 'On break'
                          ? 'bg-[#fef3c7] text-[#92580a]'
                          : 'bg-[#eff1eb] text-[#4c5a4c]'
                      }`}
                    >
                      {emp.shiftStatus}
                    </span>
                  </td>
                  <td className="py-3 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        emp.deviceCheckIn === 'Recent'
                          ? 'bg-[#e5f1dc] text-[#2c5e21]'
                          : emp.deviceCheckIn === 'Stale'
                          ? 'bg-[#fbf2cf] text-[#845c10]'
                          : 'bg-[#eff1eb] text-[#4c5a4c]'
                      }`}
                    >
                      {emp.deviceCheckIn}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-[#2c3a2c] tabular-nums">
                    {formatIstDateTime(emp.currentShiftStart)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
