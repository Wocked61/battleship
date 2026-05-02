from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import random

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

GRID_SIZE = 10
SHIPS = [5, 4, 3, 3, 2]  # Carrier, Battleship, Cruiser, Submarine, Destroyer

# ── Models ──────────────────────────────────────────────────────────────────

class AttackRequest(BaseModel):
    hits: list[list[int]]    # cells AI has hit so far [[r,c], ...]
    misses: list[list[int]]  # cells AI has missed so far
    sunk_sizes: list[int]    # sizes of ships the AI has already sunk

class PlacementRequest(BaseModel):
    seed: Optional[int] = None

# ── Ship placement ───────────────────────────────────────────────────────────

def place_ships(seed=None):
    if seed is not None:
        random.seed(seed)
    grid = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]
    placements = []
    for size in SHIPS:
        placed = False
        while not placed:
            horizontal = random.choice([True, False])
            if horizontal:
                r = random.randint(0, GRID_SIZE - 1)
                c = random.randint(0, GRID_SIZE - size)
                cells = [[r, c + i] for i in range(size)]
            else:
                r = random.randint(0, GRID_SIZE - size)
                c = random.randint(0, GRID_SIZE - 1)
                cells = [[r + i, c] for i in range(size)]
            if all(grid[rr][cc] == 0 for rr, cc in cells):
                for rr, cc in cells:
                    grid[rr][cc] = 1
                placements.append({"size": size, "cells": cells})
                placed = True
    return placements

# ── Probability heatmap ──────────────────────────────────────────────────────

def compute_heatmap(hits, misses, remaining_ships):
    hit_set = set(map(tuple, hits))
    miss_set = set(map(tuple, misses))
    blocked = hit_set | miss_set

    prob = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]

    for size in remaining_ships:
        # horizontal placements
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE - size + 1):
                cells = [(r, c + i) for i in range(size)]
                if any(cell in miss_set for cell in cells):
                    continue
                for cell in cells:
                    prob[cell[0]][cell[1]] += 1
        # vertical placements
        for r in range(GRID_SIZE - size + 1):
            for c in range(GRID_SIZE):
                cells = [(r + i, c) for i in range(size)]
                if any(cell in miss_set for cell in cells):
                    continue
                for cell in cells:
                    prob[cell[0]][cell[1]] += 1

    # Boost cells adjacent to hits (target mode)
    for r, c in hits:
        for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < GRID_SIZE and 0 <= nc < GRID_SIZE and (nr, nc) not in blocked:
                prob[nr][nc] += 50

    # Zero out already-attacked cells
    for r, c in blocked:
        prob[r][c] = 0

    return prob

def best_move(prob):
    max_val = -1
    candidates = []
    for r in range(GRID_SIZE):
        for c in range(GRID_SIZE):
            if prob[r][c] > max_val:
                max_val = prob[r][c]
                candidates = [(r, c)]
            elif prob[r][c] == max_val:
                candidates.append((r, c))
    return list(random.choice(candidates))

# ── Routes ───────────────────────────────────────────────────────────────────

@app.post("/place-ships")
def api_place_ships(req: PlacementRequest):
    placements = place_ships(req.seed)
    return {"placements": placements}

@app.post("/ai-move")
def ai_move(req: AttackRequest):
    all_ship_sizes = SHIPS[:]
    remaining = all_ship_sizes[:]
    for size in req.sunk_sizes:
        if size in remaining:
            remaining.remove(size)

    prob = compute_heatmap(req.hits, req.misses, remaining)
    move = best_move(prob)

    # Flatten heatmap for frontend visualization
    flat = [prob[r][c] for r in range(GRID_SIZE) for c in range(GRID_SIZE)]
    max_p = max(flat) if max(flat) > 0 else 1
    normalized = [round(v / max_p, 3) for v in flat]

    return {"move": move, "heatmap": normalized}
