import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Modal } from '../components/Modal';
import type { Department, Employee } from '../types/workiq';

interface EmployeesPageProps {
  token: string;
  refreshSignal: number;
  departments: Department[];
  onDataChanged: () => void;
}

export const EmployeesPage: React.FC<EmployeesPageProps> = ({
  token,
  refreshSignal,
  departments,
  onDataChanged,
}) => {
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formDeptId, setFormDeptId] = useState('');
  const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadRoster = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('q', search.trim());
      if (departmentId) qs.set('departmentId', departmentId);
      if (accountStatus) qs.set('accountStatus', accountStatus);
      const data = await apiRequest<Employee[]>(`/api/employees?${qs.toString()}`, token);
      setEmployees(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal, departmentId, accountStatus]);

  const openAdd = () => {
    setFormName('');
    setFormCode('');
    setFormEmail('');
    setFormDeptId(departments[0] ? String(departments[0].id) : '');
    setFormStatus('Active');
    setFormError(null);
    setShowAddModal(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormName(emp.name);
    setFormCode(emp.employeeCode);
    setFormEmail(emp.workEmail);
    setFormDeptId(String(emp.departmentId));
    setFormStatus(emp.accountStatus);
    setFormError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editingEmployee) {
        await apiRequest(`/api/employees/${editingEmployee.id}`, token, {
          method: 'PUT',
          body: JSON.stringify({
            name: formName,
            employeeCode: formCode,
            workEmail: formEmail,
            departmentId: Number(formDeptId),
            accountStatus: formStatus,
          }),
        });
        setEditingEmployee(null);
      } else {
        await apiRequest('/api/employees', token, {
          method: 'POST',
          body: JSON.stringify({
            name: formName,
            employeeCode: formCode,
            workEmail: formEmail,
            departmentId: Number(formDeptId),
          }),
        });
        setShowAddModal(false);
      }
      await loadRoster();
      onDataChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save employee');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      {/* Header */}
      <div className="px-6 pt-5 pb-4 flex items-center justify-between gap-4">
        <h2 className="text-[16px] font-bold text-[#152215]">Employee roster</h2>
        <button
          type="button"
          onClick={openAdd}
          className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add employee
        </button>
      </div>

      {/* Filters */}
      <div className="px-6 pb-5 flex flex-wrap items-end gap-3 border-b border-[#ecefe6]">
        <div>
          <label className="block text-[12px] font-semibold text-[#233223] mb-1">Search</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadRoster()}
              placeholder="Name, email, or code"
              className="h-10 w-[200px] px-3 rounded-lg border border-[#d6ddd0] text-[13px] text-[#152215]"
            />
            <button
              type="button"
              onClick={loadRoster}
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
            value={accountStatus}
            onChange={(e) => setAccountStatus(e.target.value)}
            className="h-10 min-w-[160px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
          >
            <option value="">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
              <th className="py-3 px-6">Employee</th>
              <th className="py-3 px-6">Department</th>
              <th className="py-3 px-6">Account</th>
              <th className="py-3 px-6">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1e8] text-[13px]">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-10 text-center text-[#5e6b5e]">
                  Loading employees...
                </td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-10 text-center text-[#5e6b5e]">
                  No employees found.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-6">
                    <div className="font-bold text-[#152215]">{emp.name}</div>
                    <div className="text-[11px] text-[#667466] tabular-nums">
                      {emp.employeeCode} · ID {emp.id} · {emp.workEmail}
                    </div>
                  </td>
                  <td className="py-3 px-6 text-[#2c3a2c]">{emp.departmentName}</td>
                  <td className="py-3 px-6">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        emp.accountStatus === 'Active'
                          ? 'bg-[#e5f1dc] text-[#2c5e21]'
                          : 'bg-[#eff1eb] text-[#4c5a4c]'
                      }`}
                    >
                      {emp.accountStatus}
                    </span>
                  </td>
                  <td className="py-3 px-6">
                    <button
                      type="button"
                      onClick={() => openEdit(emp)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] cursor-pointer"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {(showAddModal || editingEmployee) && (
        <Modal
          title={editingEmployee ? 'Edit employee' : 'Add employee'}
          onClose={() => {
            setShowAddModal(false);
            setEditingEmployee(null);
          }}
        >
          <form onSubmit={handleSave} className="space-y-4">
            {formError && (
              <div className="rounded-lg bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2 text-xs font-medium text-[#b91c1c]">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">Name</label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Employee code
              </label>
              <input
                type="text"
                required
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Work email
              </label>
              <input
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Department
              </label>
              <select
                value={formDeptId}
                onChange={(e) => setFormDeptId(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#d6ddd0] bg-white text-sm font-semibold text-[#152215]"
              >
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            {editingEmployee && (
              <div>
                <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                  Account status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Inactive')}
                  className="w-full h-11 px-3 rounded-lg border border-[#d6ddd0] bg-white text-sm font-semibold text-[#152215]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            )}
            <div className="pt-1">
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save employee'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
