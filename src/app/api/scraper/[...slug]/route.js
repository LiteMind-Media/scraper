// Scraper API route: proxy to upstream when configured, otherwise serve demo data
import * as demo from "@/lib/scraper/demo";
import * as bdl from "@/lib/scraper/providers/balldontlie";

export async function GET(req, { params }) {
  const url = new URL(req.url);
  const slugArr = Array.isArray(params?.slug) ? params.slug : [];
  const slug = slugArr.join("/");
  const provider = (process.env.SCRAPER_PROVIDER || "auto").toLowerCase();
  const base = process.env.SCRAPER_API_BASE;

  // Health endpoint
  if (slug === "health") {
    const mode = base && provider !== "demo" && provider !== "balldontlie" ? "proxy" : (provider === "balldontlie" ? "balldontlie" : "demo");
    const probe = url.searchParams.get("probe") === "1";
    let reachable = null;
    let probeDetail = null;
    if (probe && mode === "proxy" && base) {
      try {
        // Prefer upstream /health; fallback to /teams
        const healthUrl = `${base.replace(/\/$/, "")}/health`;
        let res = await fetch(healthUrl, { headers: { accept: "application/json" } });
        if (!res.ok) {
          const teamsUrl = `${base.replace(/\/$/, "")}/teams`;
          res = await fetch(teamsUrl, { headers: { accept: "application/json" } });
        }
        reachable = res.ok;
        probeDetail = `${res.status} ${res.statusText}`;
      } catch (e) {
        reachable = false;
        probeDetail = String(e);
      }
    }
    return new Response(
      JSON.stringify({ ok: true, provider: mode, upstream: mode === "proxy" ? base : null, reachable, probeDetail }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }

  const useDemo = provider === "demo" || (!base && provider !== "balldontlie");
  const useBDL = provider === "balldontlie";

  // Demo provider handling
  if (useDemo) {
    try {
      let data = null;
      switch (slug) {
        case "live-scores":
          data = demo.liveScores();
          break;
        case "teams":
          data = demo.teams();
          break;
        case "players":
          data = demo.players();
          break;
        case "games":
          data = demo.games();
          break;
        case "matchups":
          data = demo.matchups();
          break;
        case "player-stats": {
          const window = Number(url.searchParams.get("window") || 10);
          data = demo.playerStats(window);
          break;
        }
        case "boxscore": {
          const game_id = url.searchParams.get("game_id") || undefined;
          data = demo.boxscore(game_id);
          break;
        }
        case "team-top-players": {
          // Demo: return empty list or basic placeholder
          data = [];
          break;
        }
        default:
          return new Response(
            JSON.stringify({ error: "Unknown endpoint in demo provider" }),
            { status: 404, headers: { "content-type": "application/json" } }
          );
      }
      return new Response(JSON.stringify(data), { status: 200, headers: { "content-type": "application/json" } });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Demo provider error", detail: String(err) }),
        { status: 500, headers: { "content-type": "application/json" } }
      );
    }
  }

  // Balldontlie provider handling (real public API)
  if (useBDL) {
    try {
      let data = null;
      switch (slug) {
        case "teams":
          data = await bdl.teams();
          break;
        case "players":
          data = await bdl.players({ limit: 200 });
          break;
        case "games": {
          const date = url.searchParams.get("date") || undefined;
          data = await bdl.games({ date });
          break;
        }
        case "live-scores":
          data = await bdl.liveScores();
          break;
        case "player-stats": {
          const window = Number(url.searchParams.get("window") || 10);
          data = await bdl.playerStats({ window });
          break;
        }
        case "matchups":
          data = await bdl.matchups();
          break;
        case "boxscore": {
          const game_id = url.searchParams.get("game_id") || undefined;
          data = await bdl.boxscore(game_id);
          break;
        }
        case "team-top-players": {
          // Not supported by BDL; return empty list
          data = [];
          break;
        }
        default:
          return new Response(
            JSON.stringify({ error: "Unknown endpoint for balldontlie provider" }),
            { status: 404, headers: { "content-type": "application/json" } }
          );
      }
      return new Response(JSON.stringify(data ?? null), { status: 200, headers: { "content-type": "application/json" } });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Balldontlie provider error", detail: String(err) }),
        { status: 502, headers: { "content-type": "application/json" } }
      );
    }
  }

  // Proxy to upstream base
  try {
    const target = `${base.replace(/\/$/, "")}/${slug}${url.search}`;
    const res = await fetch(target, { headers: { accept: "application/json" } });
    const body = await res.text();
    const contentType = res.headers.get("content-type") || "application/json";
    return new Response(body, { status: res.status, headers: { "content-type": contentType } });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Upstream fetch failed", detail: String(err) }),
      { status: 502, headers: { "content-type": "application/json" } }
    );
  }
}
