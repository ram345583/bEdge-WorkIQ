import React, { useEffect, useState } from 'react';
import { apiRequest, formatIstDateTime } from '../lib/api';
import type { AuditLog } from '../types/workiq';

interface AdministrationAuditPageProps {
  token: string;
  refreshSignal: number;
}

interface RoleRecord {
  id: number;
  email: string;
  roleName: string;
  active: number;
  permissions: string[];
}

export const AdministrationAuditPage: React.FC<AdministrationAuditPageProps> = ({
  token,
  refreshSignal,
}) => {
  const [subTab, setSubTab] = useState<'audit' | 'roles'>('audit');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [auditItems, roleItems] = await Promise.all([
        apiRequest<AuditLog[]>('/api/audit-logs', token),
        apiRequest<RoleRecord[]>('/api/roles', token),
      ]);
      setLogs(auditItems);
      setRoles(roleItems);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      <div className="px-6 pt-3 border-b border-[#ecefe6] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'audit'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
          }`}
        >
          Audit history
        </button>
        <button
          type="button"
          onClick={() => setSubTab('roles')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'roles'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
          }`}
        >
          Roles &amp; access
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-[13px] text-[#5e6b5e]">Loading audit trail...</div>
      ) : subTab === 'audit' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-6">Action</th>
                <th className="py-3 px-6">Target</th>
                <th className="py-3 px-6">Admin</th>
                <th className="py-3 px-6">Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-6 text-[#152215]">{log.action}</td>
                  <td className="py-3 px-6 text-[#2c3a2c]">{log.target}</td>
                  <td className="py-3 px-6 text-[#2c3a2c]">{log.adminEmail}</td>
                  <td className="py-3 px-6 text-[#2c3a2c] tabular-nums">
                    {formatIstDateTime(log.recordedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-6">Administrator</th>
                <th className="py-3 px-6">Role</th>
                <th className="py-3 px-6">Permissions</th>
                <th className="py-3 px-6">Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {roles.map((r) => (
                <tr key={r.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-6 font-bold text-[#152215]">{r.email}</td>
                  <td className="py-3 px-6 text-[#2c3a2c]">{r.roleName}</td>
                  <td className="py-3 px-6 text-[#526052]">{r.permissions.join(' · ')}</td>
                  <td className="py-3 px-6">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e5f1dc] text-[#2c5e21]">
                      Active
                    </span>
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
