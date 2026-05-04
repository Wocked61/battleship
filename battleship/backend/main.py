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
SHIPS = [5, 4, 3, 3, 2]

# ── Models ────────────────────────────────────────────────────────────────────

class AttackRequest(BaseModel):
    hits: list[list[int]]
    misses: list[list[int]]
    sunk_sizes: list[int]
    difficulty: str = "medium"  # "easy" | "medium" | "hard"

class PlacementRequest(BaseModel):
    seed: Optional[int] = None
    difficulty: str = "medium"

# ── Ship placement ────────────────────────────────────────────────────────────

def try_place(grid, size, r_range, c_range):
    """Try up to 200 times to place a ship within given row/col ranges. Returns cells or None."""
    for _ in range(200):
        horizontal = random.choice([True, False])
        if horizontal:
            r = random.randint(r_range[0], r_range[1])
            c = random.randint(c_range[0], max(c_range[0], c_range[1] - size + 1))
            cells = [[r, c + i] for i in range(size)]
        else:
            r = random.randint(r_range[0], max(r_range[0], r_range[1] - size + 1))
            c = random.randint(c_range[0], c_range[1])
            cells = [[r + i, c] for i in range(size)]
        if all(0 <= rr < GRID_SIZE and 0 <= cc < GRID_SIZE and grid[rr][cc] == 0
               for rr, cc in cells):
            return cells
    return None

def min_dist(cells, placements):
    """Minimum Manhattan distance from any cell in cells to any already-placed ship cell."""
    if not placements:
        return 999
    placed_cells = [c for p in placements for c in p["cells"]]
    return min(abs(r - pr) + abs(c - pc) for r, c in cells for pr, pc in placed_cells)

def place_ships_easy(seed=None):
    """Cluster all ships in a random quadrant — easy to find."""
    if seed is not None:
        random.seed(seed)
    # Pick a random quadrant (top-left, top-right, bottom-left, bottom-right)
    qr = random.choice([0, 1])  # 0=top half, 1=bottom half
    qc = random.choice([0, 1])  # 0=left half, 1=right half
    r_range = (qr * 5, qr * 5 + 5)
    c_range = (qc * 5, qc * 5 + 5)

    grid = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]
    placements = []
    for size in SHIPS:
        # Try to fit in quadrant first, fall back to full grid
        cells = try_place(grid, size, r_range, c_range)
        if cells is None:
            cells = try_place(grid, size, (0, GRID_SIZE - 1), (0, GRID_SIZE - 1))
        for rr, cc in cells:
            grid[rr][cc] = 1
        placements.append({"size": size, "cells": cells})
    return placements

def place_ships_medium(seed=None):
    """Standard random placement — no constraints."""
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

def place_ships_hard(seed=None):
    """Maximally spread ships — each new ship placed as far as possible from existing ones."""
    if seed is not None:
        random.seed(seed)
    grid = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]
    placements = []
    for size in SHIPS:
        best_cells = None
        best_dist = -1
        # Sample many candidates and pick the one farthest from existing ships
        for _ in range(300):
            horizontal = random.choice([True, False])
            if horizontal:
                r = random.randint(0, GRID_SIZE - 1)
                c = random.randint(0, GRID_SIZE - size)
                cells = [[r, c + i] for i in range(size)]
            else:
                r = random.randint(0, GRID_SIZE - size)
                c = random.randint(0, GRID_SIZE - 1)
                cells = [[r + i, c] for i in range(size)]
            if not all(grid[rr][cc] == 0 for rr, cc in cells):
                continue
            d = min_dist(cells, placements)
            if d > best_dist:
                best_dist = d
                best_cells = cells
        if best_cells is None:
            # Fallback: any valid placement
            best_cells = try_place(grid, size, (0, GRID_SIZE - 1), (0, GRID_SIZE - 1))
        for rr, cc in best_cells:
            grid[rr][cc] = 1
        placements.append({"size": size, "cells": best_cells})
    return placements

def place_ships(difficulty="medium", seed=None):
    if difficulty == "easy":
        return place_ships_easy(seed)
    elif difficulty == "hard":
        return place_ships_hard(seed)
    else:
        return place_ships_medium(seed)

# ── Heatmap strategies ────────────────────────────────────────────────────────

def normalize(prob):
    flat = [prob[r][c] for r in range(GRID_SIZE) for c in range(GRID_SIZE)]
    max_p = max(flat) if max(flat) > 0 else 1
    return [round(v / max_p, 3) for v in flat]

def best_move(prob):
    """Pick highest scoring cell, break ties randomly."""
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

def unattacked(hits, misses):
    attacked = set(map(tuple, hits)) | set(map(tuple, misses))
    return [(r, c) for r in range(GRID_SIZE) for c in range(GRID_SIZE) if (r, c) not in attacked]

# EASY: pure random — flat heatmap, picks any unattacked cell
def heatmap_easy(hits, misses, remaining):
    hit_set  = set(map(tuple, hits))
    miss_set = set(map(tuple, misses))
    blocked  = hit_set | miss_set
    prob = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]
    for r in range(GRID_SIZE):
        for c in range(GRID_SIZE):
            if (r, c) not in blocked:
                prob[r][c] = 1  # uniform — all cells equal
    return prob

# MEDIUM: probability heatmap + hunt/target adjacency boost
def heatmap_medium(hits, misses, remaining):
    hit_set  = set(map(tuple, hits))
    miss_set = set(map(tuple, misses))
    blocked  = hit_set | miss_set
    prob = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]

    for size in remaining:
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE - size + 1):
                cells = [(r, c + i) for i in range(size)]
                if any(cell in miss_set for cell in cells):
                    continue
                for cell in cells:
                    prob[cell[0]][cell[1]] += 1
        for r in range(GRID_SIZE - size + 1):
            for c in range(GRID_SIZE):
                cells = [(r + i, c) for i in range(size)]
                if any(cell in miss_set for cell in cells):
                    continue
                for cell in cells:
                    prob[cell[0]][cell[1]] += 1

    # Target mode: boost adjacents to hits
    for r, c in hits:
        for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < GRID_SIZE and 0 <= nc < GRID_SIZE and (nr, nc) not in blocked:
                prob[nr][nc] += 50

    for r, c in blocked:
        prob[r][c] = 0

    return prob

# HARD: parity-optimized heatmap + strong directional targeting after hits
def heatmap_hard(hits, misses, remaining):
    hit_set  = set(map(tuple, hits))
    miss_set = set(map(tuple, misses))
    blocked  = hit_set | miss_set
    prob = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]

    min_ship = min(remaining) if remaining else 2

    for size in remaining:
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE - size + 1):
                cells = [(r, c + i) for i in range(size)]
                if any(cell in miss_set for cell in cells):
                    continue
                for cell in cells:
                    prob[cell[0]][cell[1]] += 1
        for r in range(GRID_SIZE - size + 1):
            for c in range(GRID_SIZE):
                cells = [(r + i, c) for i in range(size)]
                if any(cell in miss_set for cell in cells):
                    continue
                for cell in cells:
                    prob[cell[0]][cell[1]] += 1

    # Parity mask during hunt: only consider cells where (r+c) % min_ship == 0
    # This ensures every ship of min_ship size must overlap at least one parity cell
    if not hits:
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE):
                if (r + c) % min_ship != 0:
                    prob[r][c] = 0

    # Directional targeting: after hits, determine orientation and focus hard
    if hits:
        # Find active hits (not part of a fully sunk ship) — approximate:
        # boost adjacents strongly, and if we can infer direction, boost that axis more
        active_hits = list(hit_set)

        # Try to detect orientation from collinear hits
        rows = [r for r, c in active_hits]
        cols = [c for r, c in active_hits]
        same_row = len(set(rows)) == 1
        same_col = len(set(cols)) == 1

        for r, c in active_hits:
            for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
                nr, nc = r + dr, c + dc
                if not (0 <= nr < GRID_SIZE and 0 <= nc < GRID_SIZE):
                    continue
                if (nr, nc) in blocked:
                    continue
                boost = 120  # base hard boost (vs 50 medium)
                # Double down on confirmed axis
                if same_row and dr == 0:
                    boost = 250
                if same_col and dc == 0:
                    boost = 250
                prob[nr][nc] += boost

    for r, c in blocked:
        prob[r][c] = 0

    return prob

# ── Routes ────────────────────────────────────────────────────────────────────

@app.post("/place-ships")
def api_place_ships(req: PlacementRequest):
    placements = place_ships(req.difficulty, req.seed)
    return {"placements": placements}

@app.post("/ai-move")
def ai_move(req: AttackRequest):
    remaining = SHIPS[:]
    for size in req.sunk_sizes:
        if size in remaining:
            remaining.remove(size)

    diff = req.difficulty.lower()

    if diff == "easy":
        prob = heatmap_easy(req.hits, req.misses, remaining)
    elif diff == "hard":
        prob = heatmap_hard(req.hits, req.misses, remaining)
    else:
        prob = heatmap_medium(req.hits, req.misses, remaining)

    move = best_move(prob)

    return {"move": move, "heatmap": normalize(prob)}