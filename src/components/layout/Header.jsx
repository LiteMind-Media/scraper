"use client";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";

export function Header({ title = "Live Sports Tools", subtitle, icon }) {
  const pathname = usePathname();
  const router = useRouter();
  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    if (isDark) root.classList.remove("dark");
    else root.classList.add("dark");
  };
  const toggleMobileSidebar = () => {
    const root = document.documentElement;
    const open = root.classList.toggle("mobile-sidebar-open");
    try { localStorage.setItem("mobile-sidebar-open", open ? "1" : "0"); } catch {}
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('mobile-sidebar-toggle'));
  };
  const toggleSidebar = () => {
    const root = document.documentElement;
    const collapsed = root.classList.toggle("sidebar-collapsed");
    try { localStorage.setItem("sidebar-collapsed", collapsed ? "1" : "0"); } catch {}
    // Notify listeners
    window.dispatchEvent(new Event("sidebar-toggle"));
  };
  const isBasketballScanner = pathname?.startsWith("/basketball/scanner");
  const isBasketball = pathname?.startsWith("/basketball");
  return (
    <header className="sticky top-0 z-10 border-b border-brand-100 bg-white/80 backdrop-blur dark:bg-zinc-900/80 dark:border-brand-900/40">
  <div className="pl-0 md:pl-64 py-3 flex items-center px-4 md:px-6">
        <div className="flex-1">
          <div className="flex items-center gap-3 justify-start">
            <button
              className="md:hidden ml-2 inline-flex items-center justify-center rounded-md border border-brand-200 dark:border-brand-800 p-2 text-sm hover:bg-brand-50 dark:hover:bg-brand-900/40"
              aria-label="Open menu"
              onClick={toggleMobileSidebar}
            >
              ☰
            </button>
            <span className="inline-flex items-center">
              <Image src="/logo.png" alt="Proz logo" width={160} height={48} priority />
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 pr-3 md:pr-6">
          {isBasketballScanner ? (
            <button
              type="button"
              onClick={() => router.push("/basketball")}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-white text-sm font-semibold shadow-sm hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
              aria-label="Back to Dashboard"
            >
              <span>↩</span>
              <span>Back to Dashboard</span>
            </button>
          ) : isBasketball ? (
            <button
              type="button"
              onClick={() => router.push("/basketball/scanner")}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-white text-sm font-semibold shadow-sm hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
              aria-label="Launch Basketball Scanner"
            >
              <span aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                  <rect x="3" y="7" width="18" height="10" rx="2" />
                  <path d="M3 5h4M17 5h4M3 19h4M17 19h4" />
                  <path d="M7 12h10" />
                </svg>
              </span>
              <span>Launch Basketball Scanner</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
