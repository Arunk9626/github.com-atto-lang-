import React, { useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Building2,
  CreditCard,
  FileCheck2,
  Laptop,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plug,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { NavSection, NotificationItem, Organization, UserRole } from '../../types/cybershield';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  organizations: Organization[];
  activeOrgId: string;
  onChangeOrg: (orgId: string) => void;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  isAuthenticated: boolean;
  userEmail: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  globalSearch: string;
  onChangeGlobalSearch: (value: string) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onResetDemoData: () => void;
  children: React.ReactNode;
}

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ id: NavSection; label: string; Icon: typeof LayoutDashboard }>;
}> = [
  {
    label: 'Operations',
    items: [
      { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
      { id: 'endpoints', label: 'Endpoints', Icon: Laptop },
      { id: 'events', label: 'Security Events', Icon: Activity },
      { id: 'incidents', label: 'Incidents', Icon: ShieldAlert },
    ],
  },
  {
    label: 'Tenant & Governance',
    items: [
      { id: 'organization', label: 'Organization', Icon: Building2 },
      { id: 'users', label: 'Users & Roles', Icon: Users },
      { id: 'vulnerabilities', label: 'Risk & CVEs', Icon: Shield },
      { id: 'compliance', label: 'Compliance & Audit', Icon: FileCheck2 },
    ],
  },
  {
    label: 'Platform & Setup',
    items: [
      { id: 'integrations', label: 'Integrations', Icon: Plug },
      { id: 'billing', label: 'Plans & 90-Day Trial', Icon: CreditCard },
      { id: 'install-guide', label: 'GitHub & Install', Icon: BookOpen },
    ],
  },
];

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Executive Security Overview',
  endpoints: 'Endpoint Inventory & Health',
  events: 'Normalized Security Events',
  incidents: 'Incident Management',
  organization: 'Organization Management',
  users: 'Users & Role Management',
  vulnerabilities: 'Vulnerabilities & Risk Engine',
  integrations: 'Integration Center',
  compliance: 'Compliance & Audit Readiness',
  billing: 'Subscription Plans & 90-Day Trial',
  'install-guide': 'GitHub Repository & Installation Guide',
};

const AVAILABLE_ROLES: UserRole[] = [
  'Organization Admin',
  'Security Analyst',
  'Read-only Auditor',
  'SST Super Admin',
  'Support Agent',
];

export function AppShell({
  activeSection,
  onSelectSection,
  organizations,
  activeOrgId,
  onChangeOrg,
  activeRole,
  onChangeRole,
  isAuthenticated,
  userEmail,
  onSignIn,
  onSignOut,
  globalSearch,
  onChangeGlobalSearch,
  notifications,
  onMarkAllRead,
  onResetDemoData,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const activeOrg = organizations.find((o) => o.id === activeOrgId) ?? organizations[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1736] text-slate-200 select-none">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-md bg-blue-600 flex items-center justify-center text-white shrink-0">
            <Shield className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold text-white tracking-tight truncate">
              Atto-Lang CyberShield AI
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Software Solutions Technology
            </div>
          </div>
        </div>
      </div>

      {organizations.length > 0 && (
        <div className="px-4 py-3.5 border-b border-white/10">
          <label htmlFor="org-switcher" className="block text-[11px] font-medium text-slate-400 mb-1.5">
            {isAuthenticated ? 'Active Tenant Organization' : 'Tenant Context (Demo Mode)'}
          </label>
          <div className="relative">
            <Building2 className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="org-switcher"
              value={activeOrgId}
              onChange={(e) => onChangeOrg(e.target.value)}
              className="w-full bg-[#13234D] border border-white/15 rounded-md pl-8 pr-2.5 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id} className="bg-[#0B1736] text-white">
                  {org.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-2 text-[11px] font-medium text-slate-400">
              {group.label}
            </div>
            <ul className="space-y-1">
              {group.items.map(({ id, label, Icon }) => {
                const isActive = activeSection === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-white/10 text-[11px] text-slate-400 space-y-1">
        <div className="font-medium text-slate-200">
          {isAuthenticated ? 'Phase 2 · Authenticated' : 'Phase 2 · Demo Preview'}
        </div>
        <div>Intelligent Cybersecurity. Smarter Protection.</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3.5 right-3.5 p-1.5 text-slate-300 hover:text-white rounded-md"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-slate-500 truncate">
                Atto-Lang CyberShield AI / {SECTION_TITLES[activeSection]}
              </div>
              <div className="text-sm font-semibold text-slate-900 truncate">
                {activeOrg ? activeOrg.name : 'Account Onboarding'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative hidden md:block w-60">
              <Search
                className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onChangeGlobalSearch(e.target.value)}
                placeholder="Search hosts, CVEs, alerts..."
                aria-label="Global search across inventory and alerts"
                className="w-full h-9 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            {!isAuthenticated && (
              <button
                type="button"
                onClick={onSignIn}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 bg-blue-700 text-white rounded-md hover:bg-blue-800 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In with Google</span>
              </button>
            )}

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setAccountMenuOpen(false);
                }}
                className="relative h-9 px-2.5 inline-flex items-center gap-1.5 border border-slate-200 rounded-md bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium whitespace-nowrap shrink-0"
                aria-label="Open notifications"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span className="tabular-nums">{unreadCount}</span>
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg z-40">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Notifications</span>
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs text-blue-700 hover:underline font-medium"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200 max-h-72 overflow-y-auto">
                    {notifications.map((item) => (
                      <div key={item.id} className={`px-4 py-3 ${item.read ? 'bg-white' : 'bg-blue-50/40'}`}>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>{item.category}</span>
                          <span>{item.timestamp}</span>
                        </div>
                        <div className="text-xs font-medium text-slate-900 mt-0.5">{item.title}</div>
                        <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Account & Role Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className="h-9 px-3 inline-flex items-center gap-2 border border-slate-200 rounded-md bg-white text-slate-800 hover:bg-slate-50 text-xs font-medium whitespace-nowrap shrink-0"
              >
                <UserCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span className="hidden sm:inline">{activeRole}</span>
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-lg z-40 p-3.5 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {isAuthenticated ? 'Authenticated Session' : 'Preview Session'}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5 truncate">
                      {isAuthenticated ? userEmail : 'Unauthenticated local demo preview'}
                    </div>
                  </div>

                  {isAuthenticated ? (
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="text-[11px] text-slate-500">
                        Assigned Role: <strong className="text-slate-800">{activeRole}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSignOut();
                          setAccountMenuOpen(false);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label htmlFor="role-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                          Simulated Role (Preview Only)
                        </label>
                        <select
                          id="role-select"
                          value={activeRole}
                          onChange={(e) => onChangeRole(e.target.value as UserRole)}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-900 bg-slate-50"
                        >
                          {AVAILABLE_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="pt-2 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => {
                            onResetDemoData();
                            setAccountMenuOpen(false);
                          }}
                          className="w-full px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        >
                          Reset Demo Fixtures
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Mode Banner */}
        <div className="bg-blue-950 text-blue-100 px-4 sm:px-6 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-white">
              {isAuthenticated ? 'LIVE MULTI-TENANT WORKSPACE' : 'DEMO DATA MODE'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isAuthenticated
                ? `Signed in as ${userEmail} (${activeRole}) · Enforced by server ID-token auth and security rules.`
                : 'Showing synthetic demonstration telemetry. Sign in with Google to create persistent tenant organizations.'}
            </span>
          </div>
          <span className="text-blue-200 whitespace-nowrap">
            Vendor connectors: Not configured
          </span>
        </div>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

