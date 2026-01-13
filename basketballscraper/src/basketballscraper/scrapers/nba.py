from typing import Iterable, List
from datetime import datetime
import sys
from pathlib import Path
from ..models import Team, Player, Game, LiveScore, TeamStats, PlayerStats, GameBoxscoreLine
from zoneinfo import ZoneInfo

LEAGUE = "NBA"


def _ensure_nba_api_on_path() -> None:
    try:
        import nba_api  # type: ignore
        return
    except Exception:
        base = Path("/var/www/basketballscraper/external/nba_api")
        if (base / "nba_api").exists():
            sys.path.append(str(base))


class NBAScraper:
    def __init__(self) -> None:
        _ensure_nba_api_on_path()

    def fetch_teams(self) -> Iterable[Team]:
        from nba_api.stats.static import teams  # type: ignore

        data = teams.get_teams()
        result: List[Team] = []
        for t in data:
            result.append(Team(id=str(t["id"]), name=t["full_name"], league=LEAGUE))
        return result

    def fetch_players(self) -> Iterable[Player]:
        from nba_api.stats.static import players  # type: ignore

        data = players.get_players()
        result: List[Player] = []
        for p in data:
            result.append(
                Player(
                    id=str(p["id"]),
                    name=p["full_name"],
                    team_id=None,  # static players list doesn't provide current team reliably
                    position=None,
                    league=LEAGUE,
                )
            )
        return result

    def fetch_games(self) -> Iterable[Game]:
        from nba_api.stats.endpoints import scoreboardv2  # type: ignore
        import pandas as pd

        sb = scoreboardv2.ScoreboardV2(day_offset=0)
        gh: pd.DataFrame = sb.game_header.get_data_frame()
        result: List[Game] = []
        for _, row in gh.iterrows():
            date_str = row.get("GAME_DATE_EST")
            try:
                dt = datetime.fromisoformat(str(date_str))
            except Exception:
                dt = datetime.strptime(str(date_str), "%Y-%m-%dT%H:%M:%S") if "T" in str(date_str) else datetime.strptime(str(date_str), "%Y-%m-%d")
            # Convert EST to UTC for precise tipoff if possible
            dt_est = dt.replace(tzinfo=ZoneInfo("America/New_York")) if dt.tzinfo is None else dt.astimezone(ZoneInfo("America/New_York"))
            dt_utc = dt_est.astimezone(ZoneInfo("UTC"))
            status_text = row.get("GAME_STATUS_TEXT")
            try:
                status_id = int(row.get("GAME_STATUS_ID") or 0)
            except Exception:
                status_id = None
            result.append(
                Game(
                    id=str(row["GAME_ID"]),
                    date=dt,
                    home_team_id=str(row["HOME_TEAM_ID"]),
                    away_team_id=str(row["VISITOR_TEAM_ID"]),
                    league=LEAGUE,
                    tipoff_utc=dt_utc,
                    status_text=str(status_text) if status_text is not None else None,
                    status_id=status_id,
                )
            )
        return result

    def fetch_live_scores(self) -> Iterable[LiveScore]:
        from nba_api.stats.endpoints import scoreboardv2  # type: ignore
        import pandas as pd

        sb = scoreboardv2.ScoreboardV2(day_offset=0)
        gh: pd.DataFrame = sb.game_header.get_data_frame()
        ls: pd.DataFrame = sb.line_score.get_data_frame()
        result: List[LiveScore] = []
        # Build lookup of scores per game
        for _, g in gh.iterrows():
            game_id = str(g["GAME_ID"])
            home_id = str(g["HOME_TEAM_ID"])
            away_id = str(g["VISITOR_TEAM_ID"])
            live_period = g.get("LIVE_PERIOD")
            home_row = ls[(ls["GAME_ID"].astype(str) == game_id) & (ls["TEAM_ID"].astype(str) == home_id)]
            away_row = ls[(ls["GAME_ID"].astype(str) == game_id) & (ls["TEAM_ID"].astype(str) == away_id)]
            def safe_int(v):
                try:
                    return int(v) if pd.notna(v) else 0
                except Exception:
                    return 0
            home_score = safe_int(home_row.iloc[0]["PTS"]) if len(home_row) else 0
            away_score = safe_int(away_row.iloc[0]["PTS"]) if len(away_row) else 0
            result.append(
                LiveScore(
                    game_id=game_id,
                    home_score=home_score,
                    away_score=away_score,
                    period=str(live_period) if live_period is not None else None,
                )
            )
        return result

    def fetch_games_season(self, season: str) -> Iterable[Game]:
        # season format example: "2024-25"
        from nba_api.stats.endpoints import leaguegamefinder  # type: ignore
        import pandas as pd

        lgf = leaguegamefinder.LeagueGameFinder(season_nullable=season)
        df: pd.DataFrame = lgf.get_data_frames()[0]
        result: List[Game] = []
        for _, row in df.iterrows():
            game_id = str(row.get("GAME_ID"))
            if not game_id:
                continue
            date_str = row.get("GAME_DATE") or row.get("GAME_DATE_EST")
            try:
                dt = datetime.strptime(str(date_str), "%b %d, %Y")
            except Exception:
                try:
                    dt = datetime.fromisoformat(str(date_str))
                except Exception:
                    continue
            dt_utc = dt.replace(tzinfo=ZoneInfo("America/New_York")).astimezone(ZoneInfo("UTC")) if dt.tzinfo is None else dt.astimezone(ZoneInfo("UTC"))
            result.append(
                Game(
                    id=game_id,
                    date=dt,
                    home_team_id=str(row.get("HOME_TEAM_ID")),
                    away_team_id=str(row.get("VISITOR_TEAM_ID")),
                    league=LEAGUE,
                    tipoff_utc=dt_utc,
                    status_text=None,
                    status_id=None,
                )
            )
        return result

    def fetch_team_stats(self, season: str) -> Iterable[TeamStats]:
        from nba_api.stats.endpoints import leaguedashteamstats  # type: ignore
        import pandas as pd

        dash = leaguedashteamstats.LeagueDashTeamStats(season=season, per_mode_detailed="PerGame")
        df: pd.DataFrame = dash.get_data_frames()[0]
        out: List[TeamStats] = []
        for _, row in df.iterrows():
            out.append(
                TeamStats(
                    team_id=str(row.get("TEAM_ID")),
                    season=season,
                    gp=int(row.get("GP") or 0),
                    ppg=float(row.get("PTS") or 0.0),
                    opp_ppg=float(row.get("OPP_PTS") or 0.0) if "OPP_PTS" in df.columns else None,
                    ortg=float(row.get("OFF_RATING") or 0.0) if "OFF_RATING" in df.columns else None,
                    drtg=float(row.get("DEF_RATING") or 0.0) if "DEF_RATING" in df.columns else None,
                    pace=float(row.get("PACE") or 0.0) if "PACE" in df.columns else None,
                    league=LEAGUE,
                )
            )
        return out

    def fetch_player_stats(self, season: str) -> Iterable[PlayerStats]:
        from nba_api.stats.endpoints import leaguedashplayerstats  # type: ignore
        import pandas as pd

        dash = leaguedashplayerstats.LeagueDashPlayerStats(season=season, per_mode_detailed="PerGame")
        df: pd.DataFrame = dash.get_data_frames()[0]
        out: List[PlayerStats] = []
        for _, row in df.iterrows():
            out.append(
                PlayerStats(
                    player_id=str(row.get("PLAYER_ID")),
                    season=season,
                    gp=int(row.get("GP") or 0),
                    mpg=float(row.get("MIN") or 0.0),
                    ppg=float(row.get("PTS") or 0.0),
                    rpg=float(row.get("REB") or 0.0),
                    apg=float(row.get("AST") or 0.0),
                    ts_pct=float(row.get("TS_PCT") or 0.0) if "TS_PCT" in df.columns else None,
                    usg_pct=float(row.get("USG_PCT") or 0.0) if "USG_PCT" in df.columns else None,
                    team_id=str(row.get("TEAM_ID")) if row.get("TEAM_ID") is not None else None,
                    league=LEAGUE,
                )
            )
        return out

    def fetch_boxscores_for_games(self, game_ids: List[str]) -> Iterable[GameBoxscoreLine]:
        from nba_api.stats.endpoints import boxscoretraditionalv2  # type: ignore
        import pandas as pd

        results: List[GameBoxscoreLine] = []
        for gid in game_ids:
            try:
                bs = boxscoretraditionalv2.BoxScoreTraditionalV2(game_id=gid)
                df: pd.DataFrame = bs.player_stats.get_data_frame()
            except Exception:
                continue
            for _, row in df.iterrows():
                minutes_val = None
                min_str = str(row.get("MIN")) if row.get("MIN") is not None else None
                if min_str and ":" in min_str:
                    try:
                        mm, ss = min_str.split(":")
                        minutes_val = int(mm) + int(ss)/60.0
                    except Exception:
                        minutes_val = None
                else:
                    try:
                        minutes_val = float(min_str) if min_str else None
                    except Exception:
                        minutes_val = None
                results.append(
                    GameBoxscoreLine(
                        game_id=str(row.get("GAME_ID")),
                        player_id=str(row.get("PLAYER_ID")),
                        team_id=str(row.get("TEAM_ID")) if row.get("TEAM_ID") is not None else None,
                        minutes=minutes_val,
                        pts=int(row.get("PTS") or 0),
                        reb=int(row.get("REB") or 0),
                        ast=int(row.get("AST") or 0),
                        fga=int(row.get("FGA") or 0),
                        fgm=int(row.get("FGM") or 0),
                        tpa=int(row.get("FG3A") or 0),
                        tpm=int(row.get("FG3M") or 0),
                        fta=int(row.get("FTA") or 0),
                        ftm=int(row.get("FTM") or 0),
                    )
                )
        return results
