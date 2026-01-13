import React, { useEffect, useState } from "react";

export function Container({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sidebar-collapsed");
      setCollapsed(saved === "1");
    } catch {}
    const onToggle = () => {
      const root = document.documentElement;
      setCollapsed(root.classList.contains("sidebar-collapsed"));
    };
    window.addEventListener("sidebar-toggle", onToggle);
    return () => window.removeEventListener("sidebar-toggle", onToggle);
  }, []);
  return (
    <div className={`transition-all duration-200 ease-in-out ${collapsed ? 'pl-0 md:pl-0' : 'pl-0 md:pl-64'}`}>
      <main className="min-h-[calc(100vh-4rem)] p-6 bg-gradient-to-br from-violet-50 via-white to-violet-50 dark:bg-zinc-950 dark:text-white">
        {children}
      </main>
    </div>
  );
}
