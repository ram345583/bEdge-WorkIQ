import React, { useState } from 'react';
import { AttendanceReportsPage } from './AttendanceReportsPage';
import { ActivityInsightsPage } from './ActivityInsightsPage';
import { PolicyAlertsPage } from './PolicyAlertsPage';
import { AwayReviewPage } from './AwayReviewPage';
import { triggerClientCsvDownload } from '../lib/api';
import { Download } from 'lucide-react';
import type { Department, Employee } from '../types/workiq';

interface ReportsExportsPageProps {
  token: string;
  refreshSignal: number;
  employees: Employee[];
  departments: Department[];
}

type ReportTab =
  | 'attendance'
  | 'tasks'
  | 'app-web'
  | 'non-work'
  | 'policy-alerts'
  | 'away-review';

const REPORT_TABS: Array<{ id: ReportTab; label: string }> = [
  { id: 'attendance', label: 'Attendance' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'app-web', label: 'Application & Website' },
  { id: 'non-work', label: 'Non-Work' },
  { id: 'policy-alerts', label: 'Policy Alerts' },
  { id: 'away-review', label: 'Away Review' },
];

export const ReportsExportsPage: React.FC<ReportsExportsPageProps> = ({
  token,
  refreshSignal,
  employees,
  departments,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('attendance');

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 border-b border-[#e2e6da] overflow-x-auto">
        {REPORT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`pb-3 text-[13px] font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === t.id
                ? 'border-[#3d6329] text-[#152215]'
                : 'border-transparent text-[#526052] hover:text-[#152215]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'attendance' && (
        <AttendanceReportsPage
          token={token}
          refreshSignal={refreshSignal}
          employees={employees}
          departments={departments}
        />
      )}

      {activeTab === 'tasks' && (
        <div className="bg-white rounded-2xl border border-[#e4e8dc] p-6 shadow-[0_1px_2px_rgba(20,32,20,0.03)]">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#ecefe6]">
            <div>
              <h3 className="text-[15px] font-bold text-[#152215]">Tasks export</h3>
              <p className="text-xs text-[#5e6b5e] mt-0.5">
                Export employee task and shift assignment logs.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                triggerClientCsvDownload(
                  'workiq-tasks.csv',
                  ['Employee', 'Code', 'Department', 'Shift Status'],
                  employees.map((e) => [e.name, e.employeeCode, e.departmentName, e.shiftStatus])
                )
              }
              className="h-10 px-4 rounded-lg border border-[#d6ddd0] bg-white hover:bg-[#f7f9f3] text-[13px] font-bold text-[#152215] inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
          <div className="py-10 text-center text-[13px] text-[#5e6b5e]">
            No task tracking intervals recorded in this period.
          </div>
        </div>
      )}

      {activeTab === 'app-web' && (
        <ActivityInsightsPage
          token={token}
          refreshSignal={refreshSignal}
          employees={employees}
          departments={departments}
          mode="activity"
        />
      )}

      {activeTab === 'non-work' && (
        <ActivityInsightsPage
          token={token}
          refreshSignal={refreshSignal}
          employees={employees}
          departments={departments}
          mode="non-work"
        />
      )}

      {activeTab === 'policy-alerts' && (
        <PolicyAlertsPage
          token={token}
          refreshSignal={refreshSignal}
          employees={employees}
          departments={departments}
        />
      )}

      {activeTab === 'away-review' && (
        <AwayReviewPage
          token={token}
          refreshSignal={refreshSignal}
          employees={employees}
          departments={departments}
        />
      )}
    </div>
  );
};
