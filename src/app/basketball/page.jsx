"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Container } from "@/components/layout/Container";
import LiveTotalsPreview from "@/live_o_u_preview_basketball";

export default function BasketballPage() {
  const router = useRouter();
  return (
    <div className="min-h-screen">
      <Sidebar />
      <Header />
      <Container>
        <div className="px-6 mt-8 mb-4">
          <div className="max-w-prose mx-auto text-center relative">
            <h2 className="text-3xl md:text-5xl font-extrabold uppercase tracking-wider bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 bg-clip-text text-transparent dark:from-violet-400 dark:via-fuchsia-400 dark:to-pink-400">
              Basketball Live Analysis
            </h2>
            <div className="mx-auto mt-3 h-1 w-24 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 dark:from-violet-400 dark:to-pink-400" />
            <p className="mt-3 text-sm md:text-base text-zinc-600 dark:text-zinc-400">
              Real-time pace, projections, and over/under guidance for in-game decision making.
            </p>
            {/* Scanner button moved to global Header */}
          </div>
        </div>
        <LiveTotalsPreview />
      </Container>
    </div>
  );
}
