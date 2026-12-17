import React from 'react';
import {
  LayoutGrid,
  Activity,
  History,
  CalendarDays,
  FileDown,
  Clock,
  ClipboardList,
  ShieldAlert,
  ClockAlert,
  Users,
  Building2,
  Monitor,
  SlidersHorizontal,
  ShieldCheck,
  Settings,
  LogOut,
} from 'lucide-react';
import type { NavPage } from '../types/workiq';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  onSignOut: () => void;
}

interface NavGroup {
  label: string;
  items: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'WORKSPACE',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutGrid },
      { id: 'live-workforce', label: 'Live Workforce', icon: Activity },
      { id: 'employee-timeline', label: 'Employee Timeline', icon: History },
      { id: 'attendance-reports', label: 'Attendance & Reports', icon: CalendarDays },
      { id: 'reports-exports', label: 'Reports & Exports', icon: FileDown },
    ],
  },
  {
    label: 'INSIGHTS',
    items: [
      { id: 'activity', label: 'Activity', icon: Clock },
      { id: 'non-work-activity', label: 'Non-Work Activity', icon: ClipboardList },
      { id: 'policy-alerts', label: 'Policy Alerts', icon: ShieldAlert },
      { id: 'away-break-review', label: 'Away & Break Review', icon: ClockAlert },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { id: 'employees', label: 'Employees', icon: Users },
      { id: 'departments-shifts', label: 'Departments & Shifts', icon: Building2 },
      { id: 'devices', label: 'Devices', icon: Monitor },
      { id: 'policies-classification', label: 'Policies & Classification', icon: SlidersHorizontal },
      { id: 'administration-audit', label: 'Administration & Audit', icon: ShieldCheck },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate, onSignOut }) => {
  return (
    <aside className="w-[244px] shrink-0 bg-[#172819] text-white flex flex-col h-screen sticky top-0 select-none border-r border-[#243926]">
      {/* Brand Lockup */}
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full border border-white/60 flex items-center justify-center text-white font-bold text-base leading-none shrink-0">
            b
          </div>
          <div className="text-[17px] font-bold tracking-tight whitespace-nowrap">
            <span className="text-white">bEdge </span>
            <span className="text-[#edd12c]">WorkIQ</span>
          </div>
        </div>
        <div className="text-xs text-[#91a591] mt-3 pl-0.5">Employer workspace</div>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-wider text-[#7e947e]">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#364e2e] text-white font-semibold'
                        : 'text-[#e2ebe2] hover:bg-[#223624] font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[#edd12c]' : 'text-[#b2c4b2]'}`}
                    />
                    <span className="leading-snug">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sign out */}
      <div className="px-2.5 py-3 border-t border-[#263c28]">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#e2ebe2] hover:bg-[#223624] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0 text-[#b2c4b2]" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
};
