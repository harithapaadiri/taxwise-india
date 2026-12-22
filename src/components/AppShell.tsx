import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  FileText,
  GitCompareArrows,
  HelpCircle,
  History,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  User,
  X,
} from 'lucide-react';
import { FinancialYear, NavSection } from '../types/tax';
import { getFinancialYearLabel } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';
import { UserAvatar } from './UserAvatar';

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: NavSection.Dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { id: NavSection.IncomeDetails, label: 'Income Details', icon: ReceiptIndianRupee },
  { id: NavSection.TaxCalculator, label: 'Tax Calculator', icon: Calculator },
  { id: NavSection.RegimeComparison, label: 'Tax Regime Comparison', icon: GitCompareArrows },
  { id: NavSection.TaxOptimisation, label: 'Tax Optimisation', icon: TrendingDown },
  { id: NavSection.OptimisationSimulator, label: 'Optimisation Simulator', icon: SlidersHorizontal },
  { id: NavSection.Deductions, label: 'Deductions & Investments', icon: ShieldCheck },
  { id: NavSection.AiAssistant, label: 'AI Tax Assistant', icon: MessageSquareText },
  { id: NavSection.AIRecommendations, label: 'AI Recommendations', icon: Sparkles },
  { id: NavSection.TaxExplanation, label: 'Understand My Tax', icon: HelpCircle },
  { id: NavSection.AITaxSummary, label: 'AI Tax Summary', icon: FileText },
  { id: NavSection.Reports, label: 'Tax Reports', icon: FileBarChart2 },
  { id: NavSection.TaxHistory, label: 'Tax History', icon: History },
  { id: NavSection.Profile, label: 'Profile', icon: User },
  { id: NavSection.Settings, label: 'Settings', icon: Settings },
  { id: NavSection.PrivacyPolicy, label: 'Privacy Policy', icon: ShieldCheck },
];

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  userName: string;
  userEmail: string;
  financialYear: FinancialYear;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  userName,
  userEmail,
  financialYear,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigate = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-slate-900 dark:bg-[#0B1220] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] transition-[width] duration-200 ease-out sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[268px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate(NavSection.Dashboard)}
            className="flex items-center min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342] dark:focus-visible:ring-slate-300 rounded-md"
            title="Tax Saving Assistant"
          >
            <BrandLogo collapsed={sidebarCollapsed} />
          </button>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="h-8 w-8 shrink-0 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="h-9 w-9 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav
          aria-label="Main navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342] dark:focus-visible:ring-slate-300 ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-[#0F2342] text-white dark:bg-[#1E3A66] dark:text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!sidebarCollapsed && (
                  <span className="whitespace-nowrap truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate(NavSection.Profile)}
            title={sidebarCollapsed ? userName : undefined}
            className={`w-full flex items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342] ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <UserAvatar name={userName} size="sm" />
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {userName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {userEmail}
                </p>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[280px] max-w-[85vw] flex-col bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="h-10 w-10 flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeSection;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0F2342] text-white dark:bg-[#1E3A66]'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="whitespace-nowrap truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigate(NavSection.Profile)}
                className="w-full min-h-[44px] flex items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <UserAvatar name={userName} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {userName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {userEmail}
                  </p>
                </div>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-10 w-10 shrink-0 flex items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                Tax Saving Assistant
              </span>
              <span
                className="hidden sm:inline text-slate-300 dark:text-slate-600 shrink-0"
                aria-hidden="true"
              >
                /
              </span>
              <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              FY {getFinancialYearLabel(financialYear)}
            </span>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className="h-10 w-10 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342]"
              >
                <Bell className="h-[18px] w-[18px]" />
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-lg p-4 z-40">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Notifications
                    </h2>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                      Close
                    </button>
                  </div>
                  <div className="py-6 text-center">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      No new notifications
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Reminders and tax updates will appear here once configured.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
