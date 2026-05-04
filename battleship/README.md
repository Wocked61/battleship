# The Fleet — Battleship with Probability AI

A fullstack Battleship game where the AI uses **probability heatmaps** and a **hunt/target strategy** to attack intelligently.

## Stack
- **Frontend**: React + Vite
- **Backend**: Python + FastAPI

---

## Setup & Run

### Backend (Python)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

### Frontend (React)
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## How the AI Works

### Probability Heatmap
For every remaining ship, the AI counts how many valid ways that ship could fit across the board (horizontally and vertically), given what it knows from hits and misses. Each cell gets a score proportional to how often a ship could cover it.

### Hunt Mode
When no active hits are tracked, the AI picks the highest-probability cell from the heatmap.

### Target Mode
After a hit, adjacent cells get a large bonus weight (+50), focusing the AI on finishing off the ship before hunting again.

### Toggle Heatmap
During battle, click **HEAT OFF/ON** to overlay the AI's probability map on the enemy grid — great for demonstrating the AI's reasoning for the ML class presentation.

---

## Project Structure
```
battleship/
  backend/
    main.py          # FastAPI server + AI logic
    requirements.txt
  frontend/
    src/
      App.jsx           # Phase router
      PlacementPhase.jsx # Ship placement UI
      BattlePhase.jsx    # Battle UI + AI calls
      Grid.jsx           # Reusable grid component
      gameUtils.js       # Constants + helpers
    index.html
    vite.config.js
```
