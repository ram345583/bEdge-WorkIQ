import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, formatDurationMinutes, formatIstDateTime, triggerClientCsvDownload } from '../lib/api';
import { Modal } from '../components/Modal';
import type { AwayReview, Department, Employee, ShiftBreak } from '../types/workiq';

interface AwayReviewPageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
  departments: Department[];
}

export const AwayReviewPage: React.FC<AwayReviewPageProps> = ({
  token,
  refreshSignal,
  employees,
  departments,
}) => {
  const [subTab, setSubTab] = useState<'explanations' | 'breaks'>('explanations');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [findQuery, setFindQuery] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [status, setStatus] = useState('');

  const [explanations, setExplanations] = useState<AwayReview[]>([]);
  const [breaks, setBreaks] = useState<ShiftBreak[]>([]);
  const [loading, setLoading] = useState(true);

  const [reviewItem, setReviewItem] = useState<AwayReview | null>(null);
  const [reviewStatus, setReviewStatus] = useState('approved');
  const [reviewExplanation, setReviewExplanation] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (departmentId) qs.set('departmentId', departmentId);
      if (employeeId) qs.set('employeeId', employeeId);
      if (status && subTab === 'explanations') qs.set('status', status);

      if (subTab === 'explanations') {
        const data = await apiRequest<AwayReview[]>(`/api/away-reviews?${qs.toString()}`, token);
        setExplanations(data);
      } else {
        const data = await apiRequest<ShiftBreak[]>(`/api/breaks?${qs.toString()}`, token);
        setBreaks(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal, subTab]);

  const handleFindEmployee = () => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return;
    const match = employees.find(
      (e) => e.name.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q)
    );
    if (match) setEmployeeId(String(match.id));
  };

  const openReviewModal = (item: AwayReview) => {
    setReviewItem(item);
    setReviewStatus(item.status === 'pending' ? 'approved' : item.status);
    setReviewExplanation(item.explanation);
    setReviewNotes(item.reviewerNotes || '');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewItem) return;
    setSaving(true);
    try {
      await apiRequest(`/api/away-reviews/${reviewItem.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          status: reviewStatus,
          explanation: reviewExplanation,
          reviewerNotes: reviewNotes,
        }),
      });
      setReviewItem(null);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      {/* Sub-tabs */}
      <div className="px-5 pt-3 border-b border-[#ecefe6] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab('explanations')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'explanations'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
          }`}
        >
          Away explanations
        </button>
        <button
          type="button"
          onClick={() => setSubTab('breaks')}
          className={`pb-3 text-[13px] font-bold border-b-2 transition-colors cursor-pointer ${
            subTab === 'breaks'
              ? 'border-[#3d6329] text-[#152215]'
              : 'border-transparent text-[#5c6a5c] hover:text-[#152215]'
          }`}
        >
          Recorded breaks
        </button>
      </div>

      {/* Filters */}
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
        {subTab === 'explanations' && (
          <div>
            <label className="block text-[12px] font-semibold text-[#233223] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 min-w-[150px] px-3 rounded-lg border border-[#d6ddd0] bg-white text-[13px] font-semibold text-[#152215]"
            >
              <option value="">All statuses</option>
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="rejected">rejected</option>
              <option value="clarification">clarification</option>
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

      <div className="px-5 py-3 flex justify-end">
        <button
          type="button"
          onClick={() =>
            subTab === 'explanations'
              ? triggerClientCsvDownload(
                  'workiq-away-explanations.csv',
                  ['Employee', 'Explanation', 'Time (IST)', 'Status'],
                  explanations.map((x) => [x.employeeName, x.explanation, x.recordedAt, x.status])
                )
              : triggerClientCsvDownload(
                  'workiq-recorded-breaks.csv',
                  ['Employee', 'Break start', 'Break end', 'Duration (m)', 'Overrun (m)'],
                  breaks.map((b) => [
                    b.employeeName || '',
                    b.breakStart,
                    b.breakEnd || '',
                    b.durationMinutes,
                    b.overrunMinutes,
                  ])
                )
          }
          className="h-9 px-3.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center text-[13px] text-[#5e6b5e]">Loading review records...</div>
        ) : subTab === 'explanations' ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-5">Explanation</th>
                <th className="py-3 px-5">Time (IST)</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {explanations.map((item) => (
                <tr key={item.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-5 font-medium text-[#152215]">{item.employeeName}</td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{item.explanation}</td>
                  <td className="py-3 px-5 text-[#2c3a2c] tabular-nums">
                    {formatIstDateTime(item.recordedAt)}
                  </td>
                  <td className="py-3 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.status === 'approved'
                          ? 'bg-[#e5f1dc] text-[#2c5e21]'
                          : item.status === 'rejected'
                          ? 'bg-[#fee2e2] text-[#b91c1c]'
                          : 'bg-[#fbf2cf] text-[#845c10]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => openReviewModal(item)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] cursor-pointer"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Break start (IST)</th>
                <th className="py-3 px-5">Break end (IST)</th>
                <th className="py-3 px-5">Duration</th>
                <th className="py-3 px-5">Policy limit</th>
                <th className="py-3 px-5">Overrun</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1e8] text-[13px]">
              {breaks.map((b) => (
                <tr key={b.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3 px-5">
                    <div className="font-bold text-[#152215]">{b.employeeName}</div>
                    <div className="text-[11px] text-[#667466] tabular-nums">{b.employeeCode}</div>
                  </td>
                  <td className="py-3 px-5 text-[#2c3a2c]">{b.departmentName}</td>
                  <td className="py-3 px-5 tabular-nums">{formatIstDateTime(b.breakStart)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatIstDateTime(b.breakEnd)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(b.durationMinutes)}</td>
                  <td className="py-3 px-5 tabular-nums">{formatDurationMinutes(b.policyLimitMinutes)}</td>
                  <td className="py-3 px-5 tabular-nums font-semibold">
                    {formatDurationMinutes(b.overrunMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {reviewItem && (
        <Modal title={`Review away time · ${reviewItem.employeeName}`} onClose={() => setReviewItem(null)}>
          <form onSubmit={handleSaveReview} className="space-y-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Explanation
              </label>
              <input
                type="text"
                required
                value={reviewExplanation}
                onChange={(e) => setReviewExplanation(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Decision status
              </label>
              <select
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#d6ddd0] bg-white text-sm font-semibold text-[#152215]"
              >
                <option value="approved">approved</option>
                <option value="rejected">rejected</option>
                <option value="clarification">clarification</option>
                <option value="pending">pending</option>
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1.5">
                Reviewer note
              </label>
              <input
                type="text"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Optional note for audit trail"
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm text-[#152215]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-sm font-bold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save decision'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};
