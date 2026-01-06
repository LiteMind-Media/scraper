export function Sidebar() {
  return (
    <aside className="fixed top-16 bottom-0 left-0 w-64 border-r bg-white/70 backdrop-blur dark:bg-zinc-900/70 dark:border-zinc-800">
      <nav className="p-4 pt-6 space-y-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">
            Main
          </div>
          <a
            href="/"
            className="block rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-white"
          >
            Home
          </a>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">
            Sports
          </div>
          <a
            href="/basketball"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-white"
          >
            <span>🏀</span>
            <span>Basketball — Live O/U</span>
          </a>
          <a
            href="/football"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-white opacity-60"
          >
            <span>🏈</span>
            <span>Football — Coming soon</span>
          </a>
          <a
            href="/tennis"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-white opacity-60"
          >
            <span>🎾</span>
            <span>Tennis — Coming soon</span>
          </a>
          <a
            href="/ice-hockey"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-white opacity-60"
          >
            <span>🏒</span>
            <span>Ice Hockey — Coming soon</span>
          </a>
          <a
            href="/cricket"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-white opacity-60"
          >
            <span>🏏</span>
            <span>Cricket — Coming soon</span>
          </a>
        </div>
      </nav>
      <div className="absolute bottom-0 w-full p-4 text-xs text-zinc-500">
        <span className="dark:text-zinc-400">v0.1 — Basketball O/U</span>
      </div>
    </aside>
  );
}
