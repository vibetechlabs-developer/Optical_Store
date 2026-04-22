import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import {
  Bell,
  BarChart3,
  Building2,
  Command,
  FolderTree,
  History,
  LayoutGrid,
  LogOut,
  Moon,
  Search,
  ShieldUser,
  ShoppingCart,
  Sidebar,
  SidebarClose,
  Store,
  Sun,
  Truck,
  Users,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext.jsx";

const MotionDiv = motion.div;
const MotionSpan = motion.span;

const iconMap = {
  dashboard: Command,
  pos: ShoppingCart,
  "new-bills": ShoppingCart,
  crm: Users,
  "customer-prescription": Users,
  users: ShieldUser,
  categories: FolderTree,
  product: FolderTree,
  "product-master": FolderTree,
  reports: BarChart3,
  "bill-history": History,
  history: History,
  inventory: Store,
  "shop-inventary": Store,
  operations: Truck,
  "stock-transfers": Truck,
  stores: Building2,
};

const pageTitleMap = {
  dashboard: "Dashboard Overview",
  stores: "Store Management",
  crm: "User Management",
  categories: "Categories and Types",
  "product-master": "Product Master",
  "shop-inventary": "Inventory Control",
  "stock-transfers": "Stock Transfers",
  "customer-prescription": "Customer and Prescription",
  "new-bills": "Billing Desk",
  "bill-history": "Bill History",
  reports: "Reports and Insights",
};

export default function AppLayout({
  navItems,
  activeNav,
  onNavigate,
  activeTab,
  setActiveTab,
  user,
  stores,
  selectedStoreId,
  onStoreChange,
  setSelectedStoreId,
  search,
  onSearchChange,
  onLogout,
  children,
  contentKey,
  loading,
  actionMessage,
  demandsCount,
}) {
  const { theme, toggleTheme } = useTheme();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const fallbackItems = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard", section: "Dashboard" },
    { id: "stores", label: "Manage Shops", icon: "stores", section: "Administration" },
    { id: "crm", label: "Manage Users", icon: "users", section: "Administration" },
    { id: "categories", label: "Categories & Types", icon: "categories", section: "Catalogue" },
    { id: "product-master", label: "Product Master", icon: "product-master", section: "Catalogue" },
    { id: "shop-inventary", label: "Shop Inventory", icon: "shop-inventary", section: "Catalogue" },
    { id: "stock-transfers", label: "Stock Transfers", icon: "stock-transfers", section: "Catalogue" },
    { id: "customer-prescription", label: "Customer & Prescription", icon: "customer-prescription", section: "Sales & Billing" },
    { id: "new-bills", label: "New Bills", icon: "new-bills", section: "Sales & Billing" },
    { id: "bill-history", label: "Bill History", icon: "bill-history", section: "Sales & Billing" },
    { id: "reports", label: "Reports", icon: "reports", section: "Reports" },
  ];
  const safeNavItems = Array.isArray(navItems) && navItems.length ? navItems : fallbackItems;
  const currentActive = activeNav ?? activeTab ?? "dashboard";
  const handleNavigate = onNavigate ?? setActiveTab ?? (() => {});
  const handleStoreChange = onStoreChange ?? setSelectedStoreId ?? (() => {});
  const safeStores = Array.isArray(stores) ? stores : [];
  const searchValue = search ?? "";
  const handleSearchChange = onSearchChange ?? (() => {});
  const pageTitle = pageTitleMap[currentActive] || "Super Admin Dashboard";
  const sidebarWidthClass = isSidebarCollapsed ? "lg:w-[4.75rem]" : "lg:w-[var(--sidebar-width)]";
  const contentPaddingClass = isSidebarCollapsed ? "lg:pl-[4.75rem]" : "lg:pl-[var(--sidebar-width)]";

  return (
    <div className="flex min-h-screen bg-[var(--c-bg)] text-[var(--c-text)]">
      {isMobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[var(--sidebar-width)] -translate-x-full flex-col border-r border-[color-mix(in_srgb,var(--c-border)_70%,transparent)] bg-[color-mix(in_srgb,var(--c-sidebar)_78%,transparent)] shadow-[inset_-1px_0_0_rgba(255,255,255,0.04),4px_0_48px_-12px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 ease-out lg:translate-x-0 ${sidebarWidthClass} ${
          isMobileSidebarOpen ? "translate-x-0" : ""
        }`}
      >
        <div className="border-b border-[var(--c-border-subtle)] px-3 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--c-border)] bg-[var(--c-card-inner)]">
              <Command className="h-3.5 w-3.5 text-[var(--c-accent)]" aria-hidden />
            </div>
            <div className={isSidebarCollapsed ? "hidden" : ""}>
              <p className="text-sm font-semibold text-[var(--c-text)]">Vision Luxe</p>
              <p className="text-[11px] text-[var(--c-text-muted)]">Optical ERP</p>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav-scroll flex-1 overflow-y-auto px-2 py-3">
          {Array.from(new Set(safeNavItems.map((item) => item.section))).map((section) => (
            <div key={section} className="mb-4">
              <p className={`mb-1.5 px-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--c-text-muted)] ${isSidebarCollapsed ? "hidden" : ""}`}>{section}</p>
              <div className="space-y-0.5">
                {safeNavItems
                  .filter((item) => item.section === section)
                  .map((item) => {
                    const Icon = iconMap[item.icon] || LayoutGrid;
                    const active = currentActive === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          handleNavigate(item.id);
                          setIsMobileSidebarOpen(false);
                        }}
                        className={`relative flex w-full origin-left items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition-all duration-200 ease-out will-change-transform ${isSidebarCollapsed ? "justify-center px-0" : ""} ${
                          active
                            ? "scale-[1.02] bg-[var(--c-nav-active-bg)] text-[var(--c-nav-active-text)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--c-accent)_45%,transparent),0_0_0_1px_color-mix(in_srgb,var(--c-accent-2)_25%,transparent),0_14px_36px_-8px_color-mix(in_srgb,var(--c-accent)_35%,transparent)]"
                            : "text-[var(--c-nav-inactive)] hover:scale-[1.01] hover:bg-[var(--c-nav-hover-bg)] hover:text-[var(--c-text)]"
                        }`}
                        title={item.label}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden />
                        <span className={`truncate ${isSidebarCollapsed ? "hidden" : ""}`}>{item.label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className={`border-t border-[var(--c-border-subtle)] p-2.5 ${isSidebarCollapsed ? "pt-2" : ""}`}>
          <div className="mb-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] px-2.5 py-2">
            <p className={`truncate text-[11px] font-semibold text-[var(--c-text)] ${isSidebarCollapsed ? "text-center" : ""}`}>{user?.username}</p>
            <p className={`text-[11px] text-[var(--c-text-muted)] ${isSidebarCollapsed ? "hidden" : ""}`}>{user?.is_staff ? "Manager" : "Staff"}</p>
          </div>
          <div className="mb-2 flex items-center justify-between rounded-lg border border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-card)_70%,transparent)] px-2.5 py-2 text-[11px] text-[var(--c-text-muted)]">
            <span className={isSidebarCollapsed ? "hidden" : ""}>System health</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className={isSidebarCollapsed ? "hidden" : ""}>Live</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className={`flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-2.5 py-2 text-[12px] font-medium text-[var(--c-text)] transition-colors hover:border-[var(--c-text)] hover:bg-[var(--c-nav-hover-bg)] ${isSidebarCollapsed ? "px-0" : ""}`}
            title="Log out"
          >
            <LogOut className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
            <span className={isSidebarCollapsed ? "sr-only" : ""}>Log out</span>
          </button>
        </div>
      </aside>

      <div className={`relative flex min-h-screen flex-1 flex-col ${contentPaddingClass}`}>
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-16 top-20 h-56 w-56 rounded-full bg-[var(--c-accent)]/12 blur-3xl" />
          <div className="absolute right-0 top-8 h-72 w-72 rounded-full bg-[var(--c-accent-2)]/12 blur-3xl" />
          <div className="absolute bottom-0 right-1/3 h-64 w-64 rounded-full bg-[var(--c-accent-3)]/8 blur-3xl" />
        </div>
        <header className="relative sticky top-0 z-30 border-b border-[color-mix(in_srgb,var(--c-border)_65%,transparent)] bg-[var(--c-header-bg)] shadow-[0_10px_40px_-18px_rgba(15,23,42,0.14)] backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-[color-mix(in_srgb,var(--c-header-bg)_92%,transparent)] dark:shadow-[0_8px_32px_-16px_rgba(0,0,0,0.5)]">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--c-accent)_42%,transparent)] to-transparent opacity-80" aria-hidden />
          <div className="relative flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 1024) {
                      setIsMobileSidebarOpen((prev) => !prev);
                    } else {
                      setIsSidebarCollapsed((prev) => !prev);
                    }
                  }}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text-muted)] transition-colors hover:border-[var(--c-text)] hover:text-[var(--c-text)]"
                  title="Toggle sidebar"
                  aria-label="Toggle sidebar"
                >
                  {isSidebarCollapsed ? <Sidebar className="h-4 w-4" aria-hidden /> : <SidebarClose className="h-4 w-4" aria-hidden />}
                </button>
                <span className="hidden h-5 w-px bg-[var(--c-border)] md:block" />
                <h1 className="text-lg font-semibold text-[var(--c-text)] md:text-xl">{pageTitle}</h1>
              </div>
              <p className="text-xs text-[var(--c-text-muted)] md:text-sm">Manage stores, catalog and billing from one place.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden text-xs text-[var(--c-text-muted)] md:inline">{new Date().toLocaleDateString()}</span>
              <div className="relative min-w-[180px] flex-1 md:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--c-text-muted)]" aria-hidden />
                <input
                  className="w-full rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] py-2 pl-9 pr-3 text-sm text-[var(--c-input-text)] outline-none placeholder:text-[var(--c-text-muted)] focus:border-[var(--c-focus)] focus:ring-1 focus:ring-[var(--c-focus)]"
                  placeholder="Search products..."
                  value={searchValue}
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </div>
              <select
                className="rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 py-2 text-sm text-[var(--c-input-text)] outline-none focus:border-[var(--c-focus)] focus:ring-1 focus:ring-[var(--c-focus)]"
                value={selectedStoreId}
                onChange={(e) => handleStoreChange(Number(e.target.value))}
              >
                {safeStores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text-muted)] transition-colors hover:border-[var(--c-text)] hover:text-[var(--c-text)]"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" aria-hidden />
                {demandsCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full border border-[var(--c-bg)] bg-[var(--c-accent)] px-1 text-[10px] font-semibold leading-none text-white">
                    {demandsCount > 9 ? "9+" : demandsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text-muted)] transition-colors hover:border-[var(--c-text)] hover:text-[var(--c-text)]"
                title={theme === "dark" ? "Light theme" : "Dark theme"}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--c-border)] px-4 py-2 text-xs md:px-6 lg:px-8">
            {loading && <span className="text-[var(--c-text-muted)]">Loading...</span>}
            {demandsCount != null && (
              <span className="rounded-md bg-[var(--c-chip-bg)] px-2 py-1 text-[var(--c-chip-text)]">
                Open demands: <span className="font-medium text-[var(--c-chip-strong)]">{demandsCount}</span>
              </span>
            )}
            {actionMessage && (
              <MotionSpan
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-md border border-emerald-500/30 px-2 py-1 font-medium"
                style={{ background: "var(--c-success-bg)", color: "var(--c-success-text)" }}
              >
                {actionMessage}
              </MotionSpan>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 md:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <MotionDiv
              key={contentKey ?? currentActive}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mx-auto max-w-7xl"
            >
              {children}
            </MotionDiv>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
