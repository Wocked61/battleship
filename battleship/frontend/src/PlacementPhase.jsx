import React, { useState } from 'react';
import Grid from './Grid';
import { GRID_SIZE, SHIPS, emptyGrid, shipCells } from './gameUtils';

export default function PlacementPhase({ onReady }) {
  const [placed, setPlaced] = useState([]);      // [{size, name, cells}]
  const [horizontal, setHorizontal] = useState(true);
  const [hover, setHover] = useState(null);      // [r, c]

  const currentShip = SHIPS[placed.length];
  const done = placed.length === SHIPS.length;

  // Build grid display from placed ships
  const grid = emptyGrid();
  placed.forEach(({ cells }) => cells.forEach(([r, c]) => { grid[r][c] = { ship: true }; }));

  // Preview cells for current hover
  let previewCells = null;
  if (hover && currentShip) {
    previewCells = shipCells(hover[0], hover[1], currentShip.size, horizontal, grid);
  }

  // Cell data with preview overlay
  const displayGrid = grid.map((row, r) =>
    row.map((cell, c) => {
      if (cell) return cell;
      if (previewCells && previewCells.some(([pr, pc]) => pr === r && pc === c)) {
        return { preview: true };
      }
      return null;
    })
  );

  function handleClick(r, c) {
    if (done || !currentShip) return;
    const cells = shipCells(r, c, currentShip.size, horizontal, grid);
    if (!cells) return;
    setPlaced(prev => [...prev, { size: currentShip.size, name: currentShip.name, cells }]);
    setHover(null);
  }

  function handleReset() {
    setPlaced([]);
  }

  // Custom grid rendering with preview color
  const cellData = displayGrid.map(row =>
    row.map(cell => ({
      ship: cell?.ship,
      preview: cell?.preview,
    }))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
      <div style={titleStyle}>PLACE YOUR FLEET</div>

      {!done && (
        <div style={{ textAlign: 'center', color: 'var(--accent)', fontFamily: 'Orbitron', fontSize: 13 }}>
          Placing: <strong>{currentShip.name}</strong> (size {currentShip.size})
          <div style={{ marginTop: 8 }}>
            <button
              onClick={() => setHorizontal(h => !h)}
              style={btnStyle}
            >
              [{horizontal ? 'HORIZONTAL' : 'VERTICAL'}] — press to rotate
            </button>
          </div>
        </div>
      )}

      {/* Render grid manually to support preview colors */}
      <PlacementGrid
        cellData={cellData}
        onCellClick={handleClick}
        onHover={setHover}
        done={done}
      />

      <div style={{ display: 'flex', gap: 8 }}>
        {/* Ship list */}
        {SHIPS.map((s, i) => (
          <div key={i} style={{
            padding: '4px 10px',
            border: `1px solid ${i < placed.length ? 'var(--ship-ok)' : i === placed.length ? 'var(--accent)' : 'var(--border)'}`,
            color: i < placed.length ? 'var(--ship-ok)' : i === placed.length ? 'var(--accent)' : 'var(--dim)',
            fontSize: 11, fontFamily: 'Orbitron',
          }}>
            {s.name}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={handleReset} style={{ ...btnStyle, color: 'var(--dim)' }}>RESET</button>
        {done && (
          <button
            onClick={() => onReady(placed)}
            style={{ ...btnStyle, background: 'var(--accent)', color: '#000', padding: '10px 28px' }}
          >
            START BATTLE
          </button>
        )}
      </div>
    </div>
  );
}

// Inner grid with hover tracking
function PlacementGrid({ cellData, onCellClick, onHover, done }) {
  const COLS = ['A','B','C','D','E','F','G','H','I','J'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
      <div style={{ display: 'flex', marginLeft: 24 }}>
        {COLS.map(c => <div key={c} style={hdr}>{c}</div>)}
      </div>
      {cellData.map((row, r) => (
        <div key={r} style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ ...hdr, width: 20 }}>{r + 1}</div>
          {row.map((cell, c) => (
            <div
              key={c}
              onClick={() => onCellClick(r, c)}
              onMouseEnter={() => onHover([r, c])}
              onMouseLeave={() => onHover(null)}
              style={{
                width: 36, height: 36,
                border: '1px solid var(--border)',
                background: cell?.ship
                  ? 'var(--ship)'
                  : cell?.preview
                    ? 'rgba(0, 176, 144, 0.4)'
                    : 'var(--surface)',
                cursor: done ? 'default' : 'crosshair',
                transition: 'background 0.1s',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

const hdr = {
  width: 36, height: 20,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 10, color: 'var(--dim)', fontFamily: 'Share Tech Mono',
};

const btnStyle = {
  background: 'transparent',
  color: 'var(--accent)',
  border: '1px solid var(--accent)',
  padding: '6px 16px',
  fontSize: 11,
  fontFamily: 'Orbitron',
  letterSpacing: 1,
  cursor: 'pointer',
};

const titleStyle = {
  fontFamily: 'Orbitron',
  fontSize: 22,
  fontWeight: 900,
  letterSpacing: 6,
  color: 'var(--accent)',
  textShadow: '0 0 20px rgba(0,212,255,0.4)',
};
