"use client";
import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Container } from "@/components/layout/Container";
import LiveTotalsPreview from "@/live_o_u_preview_basketball";

export default function BasketballPage() {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <Header title="Basketball Live Analysis" icon={"🏀"} />
      <Container>
        <LiveTotalsPreview />
      </Container>
    </div>
  );
}
