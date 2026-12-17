import React, { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { Modal } from '../components/Modal';
import type { AttendancePolicy, Department } from '../types/workiq';

interface DepartmentsShiftsPageProps {
  token: string;
  refreshSignal: number;
  departments: Department[];
  onDataChanged: () => void;
}

export const DepartmentsShiftsPage: React.FC<DepartmentsShiftsPageProps> = ({
  token,
  refreshSignal,
  departments,
  onDataChanged,
}) => {
  const [subTab, setSubTab] = useState<'departments' | 'policies'>('departments');
  const [policies, setPolicies] = useState<AttendancePolicy[]>([]);

  const [deptModalMode, setDeptModalMode] = useState<'add' | 'rename' | null>(null);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);

  const [policyModal, setPolicyModal] = useState<AttendancePolicy | 'new' | null>(null);
  const [policyName, setPolicyName] = useState('');
  const [shiftMinutes, setShiftMinutes] = useState(540);
  const [breakMinutes, setBreakMinutes] = useState(30);
  const [awayThreshold, setAwayThreshold] = useState(10);

  const loadPolicies = async () => {
    const items = await apiRequest<AttendancePolicy[]>('/api/attendance-policies', token);
    setPolicies(items);
  };

  useEffect(() => {
    loadPolicies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

  const openAddDept = () => {
    setSelectedDept(null);
    setDeptCode('');
    setDeptName('');
    setDeptError(null);
    setDeptModalMode('add');
  };

  const openRenameDept = (d: Department) => {
    setSelectedDept(d);
    setDeptCode(d.code);
    setDeptName(d.name);
    setDeptError(null);
    setDeptModalMode('rename');
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeptError(null);
    try {
      if (deptModalMode === 'rename' && selectedDept) {
        await apiRequest(`/api/departments/${selectedDept.id}`, token, {
          method: 'PUT',
          body: JSON.stringify({ name: deptName, code: deptCode }),
        });
      } else {
        await apiRequest('/api/departments', token, {
          method: 'POST',
          body: JSON.stringify({
            name: deptName,
            code: deptCode || deptName.trim().replace(/\s+/g, '-'),
          }),
        });
      }
      setDeptModalMode(null);
      onDataChanged();
    } catch (err) {
      setDeptError(err instanceof Error ? err.message : 'Unable to save department');
    }
  };

  const openPolicyEdit = (p: AttendancePolicy | 'new') => {
    setPolicyModal(p);
    if (p === 'new') {
      setPolicyName('');
      setShiftMinutes(540);
      setBreakMinutes(30);
      setAwayThreshold(10);
    } else {
      setPolicyName(p.name);
      setShiftMinutes(p.shiftMinutes);
      setBreakMinutes(p.allowedBreakMinutes);
      setAwayThreshold(p.awayThresholdMinutes);
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (policyModal === 'new') {
      await apiRequest('/api/attendance-policies', token, {
        method: 'POST',
        body: JSON.stringify({
          name: policyName,
          shiftMinutes,
          allowedBreakMinutes: breakMinutes,
          awayThresholdMinutes: awayThreshold,
        }),
      });
    } else if (policyModal) {
      await apiRequest(`/api/attendance-policies/${policyModal.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          name: policyName,
          shiftMinutes,
          allowedBreakMinutes: breakMinutes,
          awayThresholdMinutes: awayThreshold,
        }),
      });
    }
    setPolicyModal(null);
    await loadPolicies();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 border-b border-[#e2e6da]">
        <button
          type="button"
          onClick={() => setSubTab('departments')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'departments'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#526052] hover:text-[#152215]'
          }`}
        >
          Departments
        </button>
        <button
          type="button"
          onClick={() => setSubTab('policies')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'policies'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#526052] hover:text-[#152215]'
          }`}
        >
          Attendance policies
        </button>
      </div>

      {subTab === 'departments' ? (
        <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <h2 className="text-[16px] font-bold text-[#152215]">Departments</h2>
            <button
              type="button"
              onClick={openAddDept}
              className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold cursor-pointer"
            >
              Add department
            </button>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-y border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-6">Code</th>
                <th className="py-3 px-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-6 text-[#152215] font-medium">{d.name}</td>
                  <td className="py-3 px-6 text-[#2c3a2c]">{d.code}</td>
                  <td className="py-3 px-6">
                    <button
                      type="button"
                      onClick={() => openRenameDept(d)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] cursor-pointer"
                    >
                      Rename
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <h2 className="text-[16px] font-bold text-[#152215]">Shift &amp; attendance policies</h2>
            <button
              type="button"
              onClick={() => openPolicyEdit('new')}
              className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold cursor-pointer"
            >
              Add shift template
            </button>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-y border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-6">Policy name</th>
                <th className="py-3 px-6">Shift target</th>
                <th className="py-3 px-6">Allowed break</th>
                <th className="py-3 px-6">Away threshold</th>
                <th className="py-3 px-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {policies.map((p) => (
                <tr key={p.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-6 font-bold text-[#152215]">{p.name}</td>
                  <td className="py-3 px-6 tabular-nums">{p.shiftMinutes} min</td>
                  <td className="py-3 px-6 tabular-nums">{p.allowedBreakMinutes} min</td>
                  <td className="py-3 px-6 tabular-nums">{p.awayThresholdMinutes} min</td>
                  <td className="py-3 px-6">
                    <button
                      type="button"
                      onClick={() => openPolicyEdit(p)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] cursor-pointer"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {deptModalMode && (
        <Modal
          title={deptModalMode === 'rename' ? 'Rename department' : 'Add department'}
          onClose={() => setDeptModalMode(null)}
        >
          <form onSubmit={handleSaveDept} className="space-y-4">
            {deptError && (
              <div className="rounded-lg bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2 text-xs font-medium text-[#b91c1c]">
                {deptError}
              </div>
            )}
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Department code
              </label>
              <input
                type="text"
                required
                readOnly={deptModalMode === 'rename'}
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="e.g. Engineering"
                className={`w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm font-medium ${
                  deptModalMode === 'rename' ? 'bg-[#f4f5ef] text-[#415041]' : 'bg-white text-[#152215]'
                }`}
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Department name
              </label>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm font-medium text-[#152215]"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold cursor-pointer"
            >
              Save department
            </button>
          </form>
        </Modal>
      )}

      {policyModal && (
        <Modal
          title={policyModal === 'new' ? 'Add shift template' : 'Edit shift template'}
          onClose={() => setPolicyModal(null)}
        >
          <form onSubmit={handleSavePolicy} className="space-y-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Policy name
              </label>
              <input
                type="text"
                required
                value={policyName}
                onChange={(e) => setPolicyName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#1e2c1e] mb-1">
                  Shift (min)
                </label>
                <input
                  type="number"
                  min={60}
                  value={shiftMinutes}
                  onChange={(e) => setShiftMinutes(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-[#d6ddd0] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#1e2c1e] mb-1">
                  Break (min)
                </label>
                <input
                  type="number"
                  min={0}
                  value={breakMinutes}
                  onChange={(e) => setBreakMinutes(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-[#d6ddd0] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#1e2c1e] mb-1">
                  Away alert (min)
                </label>
                <input
                  type="number"
                  min={1}
                  value={awayThreshold}
                  onChange={(e) => setAwayThreshold(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-[#d6ddd0] text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold cursor-pointer"
            >
              Save policy
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};
