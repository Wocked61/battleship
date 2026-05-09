# The Fleet — Battleship with Probability AI

A fullstack Battleship game where the AI uses probability heatmaps and a hunt/target strategy to attack intelligently.

## Stack
- Frontend: React + Vite
- Backend: Python + FastAPI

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

## Layout of the Code

The project is split into two independent applications that communicate via HTTP:

### backend/ — Game Engine & AI (Python)
- main.py — FastAPI server that handles all game logic. Creates new games, processes ship placements, validates attacks, and runs the AI opponent. This is the "brain" of the application.
- requirements.txt — List of Python packages needed (FastAPI, NumPy, etc.). Run `pip install -r requirements.txt` to install them.

### frontend/ — User Interface (React + Vite)
- src/App.jsx — Main React component that manages game flow. Routes between ship placement phase and battle phase based on game state.
- src/PlacementPhase.jsx — UI for the player to position their ships on a grid before battle starts.
- src/BattlePhase.jsx — Main battle screen where the player attacks the AI's board and sees the AI's attacks in real-time. Also displays game stats and the heatmap toggle button.
- src/Grid.jsx — Reusable grid component used to display both the player's board and the enemy board. Handles clicking cells and visual feedback.
- src/gameUtils.js — Constants (ship sizes, board dimensions) and helper functions used across components.
- src/index.css — All styling for the UI.
- src/main.jsx — Entry point that mounts the React app to the DOM.
- index.html — The HTML skeleton. React renders into this.
- package.json — List of npm packages (React, Vite, etc.) and scripts to run the dev server.
- vite.config.js — Configuration for Vite build tool (how to bundle and optimize the React app).
- public — Static assets served as-is (images, favicons, etc.).

---

## How the AI Works

### Probability Heatmap
For every remaining ship, the AI counts how many valid ways that ship could fit across the board (horizontally and vertically), given what it knows from hits and misses. Each cell gets a score proportional to how often a ship could cover it.

### Hunt Mode
When no active hits are tracked, the AI picks the highest-probability cell from the heatmap.

### Target Mode
After a hit, adjacent cells get a large bonus weight (+50), focusing the AI on finishing off the ship before hunting again.

### Toggle Heatmap
During battle, click HEAT OFF/ON to overlay the AI's probability map on the enemy grid — great for demonstrating the AI's reasoning for the ML class presentation.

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
