from dataclasses import dataclass
from typing import Optional
from datetime import datetime


@dataclass
class Team:
    id: str
    name: str
    league: str  # "NBA" or "NCAA"


@dataclass
class Player:
    id: str
    name: str
    team_id: Optional[str]
    position: Optional[str]
    league: str  # "NBA" or "NCAA"


@dataclass
class Game:
    id: str
    date: datetime
    home_team_id: str
    away_team_id: str
    league: str
    # Optional enriched metadata
    tipoff_utc: Optional[datetime] = None
    status_text: Optional[str] = None
    status_id: Optional[int] = None


@dataclass
class LiveScore:
    game_id: str
    home_score: int
    away_score: int
    period: Optional[str] = None


@dataclass
class TeamStats:
    team_id: str
    season: str
    gp: int
    ppg: float
    opp_ppg: Optional[float]
    ortg: Optional[float]
    drtg: Optional[float]
    pace: Optional[float]
    league: str


@dataclass
class PlayerStats:
    player_id: str
    season: str
    gp: int
    mpg: Optional[float]
    ppg: Optional[float]
    rpg: Optional[float]
    apg: Optional[float]
    ts_pct: Optional[float]
    usg_pct: Optional[float]
    team_id: Optional[str]
    league: str


@dataclass
class GameBoxscoreLine:
    game_id: str
    player_id: str
    team_id: Optional[str]
    minutes: Optional[float]
    pts: Optional[int]
    reb: Optional[int]
    ast: Optional[int]
    fga: Optional[int]
    fgm: Optional[int]
    tpa: Optional[int]
    tpm: Optional[int]
    fta: Optional[int]
    ftm: Optional[int]


@dataclass
class Odds:
    game_id: str
    book: str
    market: str
    line: Optional[float]
    price: Optional[float]
    captured_at: datetime
