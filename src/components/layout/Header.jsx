export function Header({ title = "Live Sports Tools", subtitle, icon }) {
  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    if (isDark) root.classList.remove("dark");
    else root.classList.add("dark");
  };
  return (
    <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur dark:bg-zinc-900/80 dark:border-zinc-800">
      <div className="pl-64 py-3 flex items-center px-6">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight dark:text-white flex items-center gap-2">
            {icon && <span className="text-2xl md:text-3xl">{icon}</span>}
            <span>{title}</span>
          </h1>
          {subtitle ? (
            <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400">
              {subtitle}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="text-sm rounded-md border px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 dark:text-white dark:border-zinc-700"
          >
            Toggle theme
          </button>
          <a
            href="/"
            className="text-sm rounded-md border px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 dark:text-white dark:border-zinc-700"
          >
            Home
          </a>
        </div>
      </div>
    </header>
  );
}
