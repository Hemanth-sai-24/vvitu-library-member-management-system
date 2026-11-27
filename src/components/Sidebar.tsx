import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  BadgeCheck,
  ReceiptIndianRupee,
  Search,
  UserCog,
  Activity,
  Database,
  IdCard,
  CalendarClock,
  LogOut,
  X,
} from 'lucide-react';
import { NavSection, Role, UserAccount } from '../types';

interface SidebarProps {
  user: UserAccount;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingFinesCount: number;
  expiredMembershipsCount: number;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

const VVITU_LOGO_PATH = '/assets/aistudio/VVITU_logo_cropped_12ec5b66.png';

export function Sidebar({
  user,
  activeSection,
  onSelectSection,
  onLogout,
  mobileOpen,
  onCloseMobile,
  pendingFinesCount,
  expiredMembershipsCount,
}: SidebarProps) {
  const [logoError, setLogoError] = useState(false);

  const getNavItems = (role: Role): Array<{ group: string; items: NavItem[] }> => {
    if (role === 'Administrator') {
      return [
        {
          group: 'Administration',
          items: [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'user-accounts', label: 'User Accounts', icon: UserCog },
            { id: 'activity-monitor', label: 'Activity Monitor', icon: Activity },
          ],
        },
        {
          group: 'Library Oversight',
          items: [
            { id: 'members', label: 'Member Directory', icon: Users },
            {
              id: 'memberships',
              label: 'Memberships',
              icon: BadgeCheck,
              count: expiredMembershipsCount || undefined,
            },
            {
              id: 'fines',
              label: 'Fine Records',
              icon: ReceiptIndianRupee,
              count: pendingFinesCount || undefined,
            },
            { id: 'search', label: 'Quick Status Search', icon: Search },
          ],
        },
        {
          group: 'System',
          items: [{ id: 'system-setup', label: 'Database & Setup', icon: Database }],
        },
      ];
    }

    if (role === 'Librarian') {
      return [
        {
          group: 'Workspace',
          items: [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'search', label: 'Search & Status', icon: Search },
          ],
        },
        {
          group: 'Member Operations',
          items: [
            { id: 'members', label: 'Member Records', icon: Users },
            { id: 'register', label: 'Register Member', icon: UserPlus },
            {
              id: 'memberships',
              label: 'Memberships & Renewals',
              icon: BadgeCheck,
              count: expiredMembershipsCount || undefined,
            },
            {
              id: 'fines',
              label: 'Fines & Payments',
              icon: ReceiptIndianRupee,
              count: pendingFinesCount || undefined,
            },
          ],
        },
        {
          group: 'System',
          items: [{ id: 'system-setup', label: 'Database & Setup', icon: Database }],
        },
      ];
    }

    // Member (Student / Faculty)
    return [
      {
        group: 'Member Portal',
        items: [
          { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
          { id: 'my-profile', label: 'Personal Profile', icon: IdCard },
          { id: 'my-membership', label: 'Membership Status', icon: CalendarClock },
          {
            id: 'my-fines',
            label: 'Fine Details',
            icon: ReceiptIndianRupee,
            count: pendingFinesCount || undefined,
          },
          { id: 'search', label: 'Status Lookup', icon: Search },
        ],
      },
    ];
  };

  const navGroups = getNavItems(user.Role);

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F1E3D] text-white w-[264px] shrink-0">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-white rounded-md p-1.5 shrink-0">
            {!logoError ? (
              <img
                src={VVITU_LOGO_PATH}
                alt="VVITU University Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <span className="px-2 py-1 text-xs font-bold text-[#D85222]">VVITU</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white leading-tight truncate font-display">
              VVITU Library
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">Member Management</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.group}>
            <p className="px-3 mb-2 text-[11px] font-semibold text-slate-400 tracking-wide">
              {group.group}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#D85222] text-white'
                          : 'text-slate-300 hover:bg-[#162A52] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate whitespace-nowrap">{item.label}</span>
                      </span>
                      {item.count !== undefined && item.count > 0 && (
                        <span
                          className={`text-xs font-mono tabular-nums shrink-0 ${
                            isActive ? 'text-white/95' : 'text-[#F27A4B]'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Signed-in User Footer */}
      <div className="p-4 border-t border-white/10 bg-[#0A152C]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#162A52] border border-white/15 flex items-center justify-center text-xs font-bold text-[#F27A4B] shrink-0">
            {user.Full_Name.split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user.Full_Name}</p>
            <p className="text-xs text-slate-400 truncate">
              {user.Role} · <span className="font-mono">{user.Username}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-200 bg-[#162A52] hover:bg-white/15 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F1E3D]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
