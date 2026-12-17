import React, { useEffect, useState } from 'react';
import { apiRequest, formatIstDateTime } from '../lib/api';
import { Modal } from '../components/Modal';
import type { ClassificationRule } from '../types/workiq';

interface PoliciesClassificationPageProps {
  token: string;
  refreshSignal: number;
}

export const PoliciesClassificationPage: React.FC<PoliciesClassificationPageProps> = ({
  token,
  refreshSignal,
}) => {
  const [subTab, setSubTab] = useState<'Application' | 'Website'>('Application');
  const [rules, setRules] = useState<ClassificationRule[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalMode, setModalMode] = useState<'add' | 'version' | null>(null);
  const [policyKey, setPolicyKey] = useState('');
  const [name, setName] = useState('');
  const [targetPattern, setTargetPattern] = useState('');
  const [category, setCategory] = useState<'work' | 'neutral' | 'non_work' | 'unknown'>('non_work');
  const [matchMethod, setMatchMethod] = useState('Keyword in name or hostname');
  const [alertThreshold, setAlertThreshold] = useState(5);
  const [approvedTraining, setApprovedTraining] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadRules = async () => {
    setLoading(true);
    try {
      const items = await apiRequest<ClassificationRule[]>(`/api/policies?ruleType=${subTab}`, token);
      setRules(items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal, subTab]);

  const openAdd = () => {
    setPolicyKey('');
    setName('');
    setTargetPattern('');
    setCategory('non_work');
    setMatchMethod('Keyword in name or hostname');
    setAlertThreshold(5);
    setApprovedTraining(false);
    setModalMode('add');
  };

  const openNewVersion = (r: ClassificationRule) => {
    setPolicyKey(r.policyKey);
    setName(r.name);
    setTargetPattern(r.targetPattern);
    setCategory(r.category);
    setMatchMethod(r.matchMethod);
    setAlertThreshold(r.alertThresholdMinutes);
    setApprovedTraining(Boolean(r.approvedTrainingException));
    setModalMode('version');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/policies', token, {
        method: 'POST',
        body: JSON.stringify({
          policyKey: policyKey || `${name.trim().toLowerCase().replace(/\s+/g, '-')}-${category}`,
          ruleType: subTab,
          name,
          targetPattern,
          category,
          matchMethod,
          alertThresholdMinutes: alertThreshold,
          approvedTrainingException: approvedTraining,
        }),
      });
      setModalMode(null);
      await loadRules();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e4e8dc] shadow-[0_1px_2px_rgba(20,32,20,0.03)] overflow-hidden">
      <div className="px-6 pt-5 pb-3 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#152215]">Classification rules</h2>
          <p className="text-[13px] text-[#5e6b5e] mt-0.5">
            Save versioned rules for future activity processing.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="h-10 px-4 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold cursor-pointer"
        >
          Add rule
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="px-6 border-b border-[#ecefe6] flex items-center gap-6">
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

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f4f5ef] border-b border-[#e8ece0] text-[12px] font-semibold text-[#485648]">
              <th className="py-3 px-6">Name and key</th>
              <th className="py-3 px-6">Definition</th>
              <th className="py-3 px-6">Saved (IST)</th>
              <th className="py-3 px-6">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1e8] text-[13px]">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-10 text-center text-[#5e6b5e]">
                  Loading classification rules...
                </td>
              </tr>
            ) : rules.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-10 text-center text-[#5e6b5e]">
                  No {subTab.toLowerCase()} classification rules saved yet.
                </td>
              </tr>
            ) : (
              rules.map((r) => (
                <tr key={r.id} className="hover:bg-[#fafbf7]">
                  <td className="py-3.5 px-6">
                    <div className="font-bold text-[#152215]">{r.name}</div>
                    <div className="text-[11px] text-[#667466]">{r.policyKey}</div>
                  </td>
                  <td className="py-3.5 px-6 text-[#2c3a2c]">
                    {r.targetPattern} · {r.category}
                  </td>
                  <td className="py-3.5 px-6 text-[#2c3a2c] tabular-nums">
                    {formatIstDateTime(r.savedAt)}
                  </td>
                  <td className="py-3.5 px-6">
                    <button
                      type="button"
                      onClick={() => openNewVersion(r)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[12px] font-bold text-[#152215] cursor-pointer"
                    >
                      New version
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalMode && (
        <Modal
          title={modalMode === 'version' ? 'Save a new version' : 'Add classification rule'}
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1">
                Policy key
              </label>
              <input
                type="text"
                required
                readOnly={modalMode === 'version'}
                value={policyKey}
                onChange={(e) => setPolicyKey(e.target.value)}
                placeholder="e.g. youtube-non-work"
                className={`w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm font-semibold ${
                  modalMode === 'version' ? 'bg-[#f4f5ef] text-[#2c3a2c]' : 'bg-white text-[#152215]'
                }`}
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm font-semibold text-[#152215]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1">
                {subTab === 'Website' ? 'Website domain' : 'Application name'}
              </label>
              <input
                type="text"
                required
                value={targetPattern}
                onChange={(e) => setTargetPattern(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm font-semibold text-[#152215]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'work' | 'neutral' | 'non_work' | 'unknown')
                }
                className="w-full h-11 px-3 rounded-lg border border-[#d6ddd0] bg-white text-sm font-semibold text-[#152215]"
              >
                <option value="work">work</option>
                <option value="neutral">neutral</option>
                <option value="non_work">non_work</option>
                <option value="unknown">unknown</option>
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1">
                Match method
              </label>
              <select
                value={matchMethod}
                onChange={(e) => setMatchMethod(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#d6ddd0] bg-white text-sm font-semibold text-[#152215]"
              >
                <option value="Keyword in name or hostname">Keyword in name or hostname</option>
                <option value="Exact match">Exact match</option>
                <option value="Hostname suffix">Hostname suffix</option>
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#1e2c1e] mb-1">
                Alert after this many non-work minutes in a shift
              </label>
              <input
                type="number"
                min={1}
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-lg border border-[#d6ddd0] text-sm font-semibold text-[#152215] tabular-nums"
              />
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={approvedTraining}
                onChange={(e) => setApprovedTraining(e.target.checked)}
                className="w-5 h-5 rounded border-[#99a599] accent-[#3d6329]"
              />
              <span className="text-[13px] font-semibold text-[#1e2c1e]">
                Approved training exception
              </span>
            </label>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-lg bg-[#edd12c] hover:bg-[#e3c61b] text-[#152215] text-[13px] font-bold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save version'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
