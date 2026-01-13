from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Optional
from nba_api.live.nba.endpoints import scoreboard
from nba_api.live.nba.endpoints import boxscore

app = FastAPI()

class GameSummary(BaseModel):
    gameId: str
    homeTeam: str
    awayTeam: str
    status: str
    startTimeUTC: Optional[str]

class GameDetail(BaseModel):
    gameId: str
    homeTeam: str
    awayTeam: str
    homeScore: int
    awayScore: int
    period: int
    clock: Optional[str]
    status: str

@app.get("/scoreboard", response_model=List[GameSummary])
async def get_scoreboard():
    sb = scoreboard.ScoreBoard()
    data = sb.get_dict()
    games = []
    for g in data.get('scoreboard', {}).get('games', []):
        games.append(GameSummary(
            gameId=g.get('gameId'),
            homeTeam=g.get('homeTeam', {}).get('teamName'),
            awayTeam=g.get('awayTeam', {}).get('teamName'),
            status=g.get('gameStatusText', 'unknown'),
            startTimeUTC=g.get('gameEt')
        ))
    return games

@app.get("/game/{game_id}", response_model=GameDetail)
async def get_game(game_id: str):
    bs = boxscore.BoxScore(game_id)
    data = bs.get_dict()
    g = data.get('game', {})
    clock = g.get('gameClock')
    period = g.get('period')
    return GameDetail(
        gameId=game_id,
        homeTeam=g.get('homeTeam', {}).get('teamName'),
        awayTeam=g.get('awayTeam', {}).get('teamName'),
        homeScore=int(g.get('homeTeam', {}).get('score', 0)),
        awayScore=int(g.get('awayTeam', {}).get('score', 0)),
        period=int(period) if period is not None else 0,
        clock=clock,
        status=g.get('gameStatusText', 'unknown')
    )
