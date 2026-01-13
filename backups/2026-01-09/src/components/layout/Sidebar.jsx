import React, { useEffect, useState } from "react";

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sidebar-collapsed");
      setCollapsed(saved === "1");
    } catch {}
    try {
      const mSaved = localStorage.getItem("mobile-sidebar-open");
      setMobileOpen(mSaved === "1" || document.documentElement.classList.contains("mobile-sidebar-open"));
    } catch {}
    const onToggle = () => {
      const root = document.documentElement;
      setCollapsed(root.classList.contains("sidebar-collapsed"));
    };
    const onMobileToggle = () => {
      const root = document.documentElement;
      setMobileOpen(root.classList.contains("mobile-sidebar-open"));
    };
    window.addEventListener("sidebar-toggle", onToggle);
    window.addEventListener("mobile-sidebar-toggle", onMobileToggle);
    return () => {
      window.removeEventListener("sidebar-toggle", onToggle);
      window.removeEventListener("mobile-sidebar-toggle", onMobileToggle);
    };
  }, []);
  const setCollapsedState = (next) => {
    const root = document.documentElement;
    if (next) root.classList.add("sidebar-collapsed");
    else root.classList.remove("sidebar-collapsed");
    setCollapsed(next);
    try { localStorage.setItem("sidebar-collapsed", next ? "1" : "0"); } catch {}
    // Notify other components to update layout
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('sidebar-toggle'));
    }
  };
  return (
    <>
      <aside
        className={`fixed top-16 bottom-0 left-0 border-r bg-violet-100/70 backdrop-blur dark:bg-violet-900/70 border-violet-200 dark:border-violet-800 transition-all duration-200 ease-in-out hidden md:block ${collapsed ? "w-16" : "w-64"}`}
      >
      <nav className="p-4 pt-6 space-y-3">
          <div>
            {!collapsed && (
              <div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">
                Main
              </div>
            )}
          <a
            href="/"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white"
          >
            <span>🏠</span>
            {!collapsed && <span>Home</span>}
          </a>
        </div>
          <div>
            {!collapsed && (
              <div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">
                Sports
              </div>
            )}
          <a
            href="/basketball"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white"
          >
            <span>🏀</span>
            {!collapsed && <span>Basketball — Live O/U</span>}
          </a>
          <a
            href="/football"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white opacity-60"
          >
            <span>🏈</span>
            {!collapsed && <span>Football — Coming soon</span>}
          </a>
          <a
            href="/tennis"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white opacity-60"
          >
            <span>🎾</span>
            {!collapsed && <span>Tennis — Coming soon</span>}
          </a>
          <a
            href="/ice-hockey"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white opacity-60"
          >
            <span>🏒</span>
            {!collapsed && <span>Ice Hockey — Coming soon</span>}
          </a>
          <a
            href="/cricket"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white"
          >
            <span>🏏</span>
            {!collapsed && <span>Cricket — Live O/U</span>}
          </a>
        </div>
      </nav>
      <div className="absolute bottom-0 w-full p-4 text-xs text-violet-700 dark:text-violet-300">
        {!collapsed && <span>v0.1 — Basketball O/U</span>}
      </div>
      {/* Edge toggle button */}
      <button
        aria-label="Toggle sidebar"
        className="absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 z-30 rounded-full border bg-white text-violet-700 shadow-sm hover:bg-violet-50 dark:bg-violet-800 dark:text-white dark:border-violet-700 w-7 h-7 flex items-center justify-center"
        onClick={() => setCollapsedState(!collapsed)}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? "›" : "‹"}
      </button>
    </aside>
      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-40 md:hidden ${mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!mobileOpen}
      >
        <div
          className={`absolute inset-0 bg-black/40 transition-opacity ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => {
            document.documentElement.classList.remove('mobile-sidebar-open');
            try { localStorage.setItem('mobile-sidebar-open', '0'); } catch {}
            window.dispatchEvent(new Event('mobile-sidebar-toggle'));
          }}
        />
        <div
          className={`absolute top-16 bottom-0 left-0 w-64 border-r bg-violet-100 dark:bg-violet-900 border-violet-200 dark:border-violet-800 transform transition-transform ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <nav className="p-4 pt-6 space-y-3">
            <a href="/" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white">
              <span>🏠</span>
              <span>Home</span>
            </a>
            <a href="/basketball" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white">
              <span>🏀</span>
              <span>Basketball — Live O/U</span>
            </a>
            <a href="/cricket" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white">
              <span>🏏</span>
              <span>Cricket — Live O/U</span>
            </a>
            <div className="opacity-60">
              <a href="/football" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white">
                <span>🏈</span>
                <span>Football — Coming soon</span>
              </a>
              <a href="/tennis" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-800 dark:text-white">
                <span>🎾</span>
                <span>Tennis — Coming soon</span>
              </a>
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}
