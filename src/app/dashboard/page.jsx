"use client";
import LiveTotalsPreview from "@/live_o_u_preview_basketball";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Container } from "@/components/layout/Container";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white">
      <Sidebar />
      <Header />
      <Container>
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <LiveTotalsPreview />
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border bg-white p-4">
              <div className="text-sm font-medium">Tips</div>
              <ul className="text-sm text-zinc-600 list-disc pl-5 mt-2 space-y-1">
                <li>Re-check pace and projections every 2–3 minutes.</li>
                <li>Avoid forcing bets when projection overlaps the line.</li>
                <li>Consider foul/pressing context; hot 3s often regress.</li>
              </ul>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <div className="text-sm font-medium">Saved presets (soon)</div>
              <p className="text-sm text-zinc-600">
                Team pace presets and auto-notes can live here.
              </p>
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
}
