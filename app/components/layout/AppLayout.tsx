import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { useUiStore } from "../../lib/store/uiStore";
import { useAuthStore } from "../../lib/store/authStore";
import { LayoutDashboard, Wallet, ArrowLeftRight, Landmark, Settings, LogOut, Menu } from "lucide-react";

export default function AppLayout() {
  const { sidebarOpen, toggleSidebar } = useUiStore();
  const { user, checkAuth, logout, isChecking, isAuthenticated } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isChecking && !isAuthenticated) {
      navigate("/login");
    }
  }, [isChecking, isAuthenticated]);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Wallets", href: "/wallets", icon: Wallet },
    { name: "Transactions", href: "/transactions", icon: ArrowLeftRight },
    { name: "Loans", href: "/loans", icon: Landmark },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-bg)]">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? "w-64 translate-x-0" : "w-0 -translate-x-full lg:w-20 lg:translate-x-0"
          } flex flex-col transition-all duration-300 ease-in-out border-r border-[var(--color-border)] bg-[var(--color-surface)] z-20 absolute lg:relative h-full overflow-hidden`}
      >
        <div className="h-16 flex items-center justify-center border-b border-[var(--color-border)] px-4">
          <Link to="/dashboard" className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
            <span className="bg-blue-600 text-white p-1.5 rounded-lg">
              <Wallet className="w-5 h-5" />
            </span>
            <span className={`font-bold text-lg tracking-tight transition-opacity overflow-hidden whitespace-nowrap ${!sidebarOpen ? "lg:opacity-0 lg:w-0" : "opacity-100"}`}>
              Gastracker
            </span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => { if (window.innerWidth < 1024) toggleSidebar(); }}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg transition-colors group touch-manipulation ${isActive
                  ? "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 font-medium"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-subtle)]"
                  }`}
                title={!sidebarOpen ? item.name : undefined}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-blue-600 dark:text-blue-400" : ""}`} />
                <span className={`transition-opacity overflow-hidden whitespace-nowrap ${!sidebarOpen ? "lg:opacity-0 lg:w-0" : "opacity-100"}`}>
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--color-border)]">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors w-full"
            title={!sidebarOpen ? "Logout" : undefined}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            <span className={`transition-opacity overflow-hidden whitespace-nowrap ${!sidebarOpen ? "lg:opacity-0 lg:w-0" : "opacity-100"}`}>
              Logout
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header / Quick Toggle */}
        <header className="h-16 flex-shrink-0 flex items-center justify-between px-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] z-10">
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSidebar}
              className="w-14 h-14 flex items-center justify-center rounded-xl text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-subtle)] active:bg-[var(--color-subtle)] transition-colors focus:outline-none touch-manipulation select-none"
              aria-label="Toggle menu"
            >
              <Menu className="w-8 h-8 pointer-events-none" />
            </button>
            <h1 className="font-semibold text-lg hidden sm:block">
              {navItems.find((item) => location.pathname.startsWith(item.href))?.name || "Dashboard"}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm border border-blue-200">
              {user?.email?.[0]?.toUpperCase() ?? "?"}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {!isChecking && <Outlet />}
        </main>

        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-10 lg:hidden"
            onClick={() => toggleSidebar()}
          />
        )}
      </div>
    </div>
  );
}
