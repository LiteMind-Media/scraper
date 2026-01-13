import argparse
from .storage import Database
from .pipeline import Pipeline
from .scrapers.nba import NBAScraper
from .scrapers.ncaa import NCAAScraper


def main() -> None:
    parser = argparse.ArgumentParser(description="Basketball Scraper CLI")

    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("init-db", help="Initialize the SQLite database")
    serve = sub.add_parser("serve", help="Run the FastAPI server")
    serve.add_argument("--host", default="0.0.0.0")
    serve.add_argument("--port", default="8000")

    scrape = sub.add_parser("scrape", help="Run a scrape and ingest")
    scrape.add_argument("--source", choices=["nba", "ncaa"], required=True)
    scrape.add_argument(
        "--entity",
        choices=["teams", "players", "games", "scores", "team-stats", "player-stats", "boxscores"],
        required=True,
    )
    scrape.add_argument("--season", help="Season string (e.g., 2024-25) for NBA backfill")
    scrape.add_argument("--date", help="ISO date (YYYY-MM-DD) for future extensions")
    scrape.add_argument("--game-id", action="append", help="Specific game_id(s) for boxscores")

    args = parser.parse_args()

    if args.cmd == "init-db":
        db = Database()
        db.init()
        db.close()
        print("Database initialized")
        return

    if args.cmd == "serve":
        import uvicorn
        uvicorn.run("basketballscraper.api.server:app", host=args.host, port=int(args.port), reload=False)
        return

    if args.cmd == "scrape":
        db = Database()
        pipe = Pipeline(db)
        scraper = NBAScraper() if args.source == "nba" else NCAAScraper()

        if args.entity == "teams":
            items = scraper.fetch_teams()
            pipe.ingest_teams(items)
            print("Ingested teams")
        elif args.entity == "players":
            items = scraper.fetch_players()
            pipe.ingest_players(items)
            print("Ingested players")
        elif args.entity == "games":
            if args.source == "nba" and args.season and hasattr(scraper, "fetch_games_season"):
                items = scraper.fetch_games_season(args.season)
            else:
                items = scraper.fetch_games()
            pipe.ingest_games(items)
            print("Ingested games")
        elif args.entity == "scores":
            items = scraper.fetch_live_scores()
            pipe.ingest_live_scores(items)
            print("Ingested live scores")
        elif args.entity == "team-stats":
            if args.source == "nba" and args.season and hasattr(scraper, "fetch_team_stats"):
                items = scraper.fetch_team_stats(args.season)
                pipe.ingest_team_stats(items)
                print("Ingested team stats")
            else:
                raise SystemExit("team-stats requires --source nba and --season")
        elif args.entity == "player-stats":
            if args.source == "nba" and args.season and hasattr(scraper, "fetch_player_stats"):
                items = scraper.fetch_player_stats(args.season)
                pipe.ingest_player_stats(items)
                print("Ingested player stats")
            else:
                raise SystemExit("player-stats requires --source nba and --season")
        elif args.entity == "boxscores":
            if args.source == "nba":
                if args.game_id and hasattr(scraper, "fetch_boxscores_for_games"):
                    items = scraper.fetch_boxscores_for_games(args.game_id)
                    pipe.ingest_boxscores(items)
                    print("Ingested NBA boxscores")
                else:
                    raise SystemExit("boxscores for NBA requires --game-id one or more times")
            elif args.source == "ncaa":
                if not args.game_id:
                    raise SystemExit("boxscores for NCAA requires --game-id")
                all_lines = []
                for gid in args.game_id:
                    lines = scraper.fetch_boxscore(gid)
                    all_lines.extend(lines)
                pipe.ingest_boxscores(all_lines)
                print("Ingested NCAA boxscores")
        db.close()


if __name__ == "__main__":
    main()
