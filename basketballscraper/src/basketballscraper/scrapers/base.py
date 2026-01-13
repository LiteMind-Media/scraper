from typing import Iterable
from ..models import Team, Player, Game, LiveScore


class Scraper:
    def fetch_teams(self) -> Iterable[Team]:
        raise NotImplementedError

    def fetch_players(self) -> Iterable[Player]:
        raise NotImplementedError

    def fetch_games(self) -> Iterable[Game]:
        raise NotImplementedError

    def fetch_live_scores(self) -> Iterable[LiveScore]:
        raise NotImplementedError
