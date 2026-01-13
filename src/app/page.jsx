"use client";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Container } from "@/components/layout/Container";

export default function Page() {
  const pins =
    typeof window !== "undefined"
      ? JSON.parse(localStorage.getItem("pinned-presets") || "[]")
      : [];
  const recent =
    typeof window !== "undefined"
      ? JSON.parse(localStorage.getItem("recent-activity") || "[]")
      : [];
  const recent3 = recent.slice(0, 3);
  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white">
      <Sidebar />
      <Header
        title="Live Sports Tools"
        subtitle={"Pick a live tool below. More sports are coming soon."}
      />
      <Container>
        <div className="max-w-6xl mx-auto">
        <section className="space-y-8">
          <div className="rounded-2xl border bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Welcome</h2>
                <p className="text-sm text-zinc-600">
                  Pick a live tool below. More sports are coming soon.
                </p>
              </div>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <a
              href="/basketball"
              className="rounded-2xl border bg-white p-6 hover:shadow-sm transition"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏀</span>
                <div>
                  <div className="font-medium">Basketball — Live O/U</div>
                  <div className="text-xs text-zinc-500">
                    Math-assisted guidance
                  </div>
                </div>
              </div>
              <div className="mt-3 inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                Updated
              </div>
            </a>
            <div className="rounded-2xl border bg-white p-6 opacity-60">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏈</span>
                <div>
                  <div className="font-medium">Football</div>
                  <div className="text-xs text-zinc-500">Coming soon</div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-6 opacity-60">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🎾</span>
                <div>
                  <div className="font-medium">Tennis</div>
                  <div className="text-xs text-zinc-500">Coming soon</div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-6 opacity-60">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏒</span>
                <div>
                  <div className="font-medium">Ice Hockey</div>
                  <div className="text-xs text-zinc-500">Coming soon</div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-6 opacity-60">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏏</span>
                <div>
                  <div className="font-medium">Cricket</div>
                  <div className="text-xs text-zinc-500">Coming soon</div>
                </div>
              </div>
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border bg-white p-6">
              <div className="flex items-center gap-2">
                <span className="text-xl">📌</span>
                <div className="font-medium">Pinned presets</div>
              </div>
              <p className="text-sm text-zinc-600 mt-2">
                Save your favorite team pace presets for quick access.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {pins.length === 0 ? (
                  <div className="rounded-xl border p-3 text-sm opacity-60 col-span-2">
                    No pinned presets yet
                  </div>
                ) : (
                  pins.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      className="rounded-xl border p-3 text-sm text-left hover:bg-zinc-50"
                      onClick={() => {
                        localStorage.setItem("preset-to-load", p.id);
                        window.location.href = "/basketball";
                      }}
                    >
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="text-xs text-zinc-500">
                        {new Date(p.ts).toLocaleString()}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-6">
              <div className="flex items-center gap-2">
                <span className="text-xl">🕒</span>
                <div className="font-medium">Recent activity</div>
              </div>
              <p className="text-sm text-zinc-600 mt-2">
                Your latest runs and notes will appear here.
              </p>
              <ul className="mt-3 space-y-2 text-sm text-zinc-600">
                {recent3.length === 0 ? (
                  <li className="opacity-60">No recent activity yet</li>
                ) : (
                  recent3.map((r, idx) => (
                    <li key={idx}>
                      <span className="text-zinc-500">
                        {new Date(r.ts).toLocaleString()} —{" "}
                      </span>
                      {r.summary}
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div className="rounded-2xl border bg-white p-6">
              <div className="flex items-center gap-2">
                <span className="text-xl">✨</span>
                <div className="font-medium">What’s new</div>
              </div>
              <ul className="mt-3 space-y-2 text-sm text-zinc-600">
                <li>Basketball moved to its own page</li>
                <li>Dropdowns show selected labels</li>
                <li>Improved mini-card layout and icons</li>
              </ul>
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-6">
            <div className="flex items-center gap-2">
              <span className="text-xl">❓</span>
              <div className="font-medium">Help & getting started</div>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600">
              <li>Open Basketball — Live O/U to start.</li>
              <li>
                Enter live score, minutes and line, then review the guidance.
              </li>
              <li>Re-check every 2–3 minutes for pace changes.</li>
            </ul>
          </div>
        </section>
        </div>
      </Container>
    </div>
  );
}
