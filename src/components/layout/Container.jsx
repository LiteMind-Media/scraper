export function Container({ children }) {
  return (
    <div className="pl-64">
      <main className="min-h-[calc(100vh-4rem)] p-6 dark:bg-zinc-950 dark:text-white">
        {children}
      </main>
    </div>
  );
}
