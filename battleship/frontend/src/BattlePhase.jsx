import React, { useState, useEffect, useRef } from 'react';
import Grid from './Grid';
import { emptyGrid, checkSunk, API } from './gameUtils';

export default function BattlePhase({ playerShips, aiShips, difficulty, onGameOver, onRestart }) {

  // Refs hold real game data — never go stale inside async callbacks
  const playerGridRef   = useRef(emptyGrid());
  const aiGridRef       = useRef(emptyGrid());
  const playerHitsRef   = useRef([]);
  const playerMissesRef = useRef([]);
  const aiHitsRef       = useRef([]);
  const aiMissesRef     = useRef([]);
  const playerSunkRef   = useRef([]);
  const aiSunkRef       = useRef([]);
  const turnRef         = useRef('player');

  // State only used to trigger re-renders
  const [, forceRender] = useState(0);
  const rerender = () => forceRender(n => n + 1);

  const [heatmap, setHeatmap]       = useState(null);
  const [showHeat, setShowHeat]     = useState(false);
  const [lastAiMove, setLastAiMove] = useState(null);
  const [log, setLog]               = useState(['Battle stations. You go first.']);
  const [thinking, setThinking]     = useState(false);
  const logRef = useRef(null);

  useEffect(() => {
    const pg = emptyGrid();
    playerShips.forEach(({ cells }) => cells.forEach(([r, c]) => { pg[r][c] = { ship: true }; }));
    playerGridRef.current = pg;

    const ag = emptyGrid();
    aiShips.forEach(({ cells }) => cells.forEach(([r, c]) => { ag[r][c] = { ship: true }; }));
    aiGridRef.current = ag;
    rerender();
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  function addLog(msg) { setLog(prev => [...prev, msg]); }

  function buildDisplayGrid(baseGrid, hits, misses) {
    return baseGrid.map((row, r) =>
      row.map((cell, c) => ({
        ship: cell?.ship,
        hit:  hits.some(([hr, hc]) => hr === r && hc === c),
        miss: misses.some(([mr, mc]) => mr === r && mc === c),
      }))
    );
  }

  function checkNewSunk(allHits, ships, alreadySunk) {
    return ships.filter(ship =>
      !alreadySunk.includes(ship) && checkSunk(allHits, ship)
    );
  }

  async function handlePlayerAttack(r, c) {
    if (turnRef.current !== 'player' || thinking) return;
    const already = [...playerHitsRef.current, ...playerMissesRef.current]
      .some(([hr, hc]) => hr === r && hc === c);
    if (already) return;

    const isHit = !!aiGridRef.current[r][c]?.ship;
    if (isHit) {
      playerHitsRef.current = [...playerHitsRef.current, [r, c]];
    } else {
      playerMissesRef.current = [...playerMissesRef.current, [r, c]];
    }

    const newSunk = checkNewSunk(playerHitsRef.current, aiShips, playerSunkRef.current);
    if (newSunk.length) {
      playerSunkRef.current = [...playerSunkRef.current, ...newSunk];
      addLog(`You sunk the enemy ${newSunk[0].name}!`);
    } else {
      addLog(isHit ? `Hit at ${colLabel(c)}${r + 1}!` : `Miss at ${colLabel(c)}${r + 1}.`);
    }

    const totalAiCells = aiShips.reduce((s, sh) => s + sh.size, 0);
    if (playerHitsRef.current.length === totalAiCells) {
      rerender();
      addLog('ALL ENEMY SHIPS SUNK — VICTORY!');
      turnRef.current = 'over';
      onGameOver('player');
      return;
    }

    turnRef.current = 'ai';
    rerender();
    setTimeout(triggerAI, 700);
  }

  async function triggerAI() {
    setThinking(true);
    addLog('AI is thinking...');
    try {
      const res = await fetch(`${API}/ai-move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hits:       aiHitsRef.current,
          misses:     aiMissesRef.current,
          sunk_sizes: aiSunkRef.current.map(s => s.size),
          difficulty: difficulty || "medium",
        }),
      });
      const data = await res.json();
      const [r, c] = data.move;
      setHeatmap(data.heatmap);
      setLastAiMove([r, c]);

      const isHit = !!playerGridRef.current[r][c]?.ship;
      if (isHit) {
        aiHitsRef.current = [...aiHitsRef.current, [r, c]];
      } else {
        aiMissesRef.current = [...aiMissesRef.current, [r, c]];
      }

      const newSunk = checkNewSunk(aiHitsRef.current, playerShips, aiSunkRef.current);
      if (newSunk.length) {
        aiSunkRef.current = [...aiSunkRef.current, ...newSunk];
        addLog(`AI sunk your ${newSunk[0].name}!`);
      } else {
        addLog(isHit ? `AI hit ${colLabel(c)}${r + 1}!` : `AI missed at ${colLabel(c)}${r + 1}.`);
      }

      const totalPlayerCells = playerShips.reduce((s, sh) => s + sh.size, 0);
      if (aiHitsRef.current.length === totalPlayerCells) {
        rerender();
        addLog('ALL YOUR SHIPS SUNK — DEFEAT.');
        turnRef.current = 'over';
        setThinking(false);
        onGameOver('ai');
        return;
      }
    } catch (e) {
      addLog('AI move error — check backend.');
    }
    turnRef.current = 'player';
    setThinking(false);
    rerender();
  }

  const turn = turnRef.current;
  const isOver = turn === 'over';
  const winner = isOver
    ? (playerHitsRef.current.length >= aiShips.reduce((s, sh) => s + sh.size, 0) ? 'player' : 'ai')
    : null;

  // On game over, reveal all enemy ships that weren't hit
  const aiDisplay = buildDisplayGrid(aiGridRef.current, playerHitsRef.current, playerMissesRef.current);
  if (isOver) {
    aiShips.forEach(({ cells }) => cells.forEach(([r, c]) => {
      if (!aiDisplay[r][c].hit) aiDisplay[r][c].ship = true;
    }));
  }

  const playerDisplay = buildDisplayGrid(playerGridRef.current, aiHitsRef.current, aiMissesRef.current);
  const totalAiCells     = aiShips.reduce((s, sh) => s + sh.size, 0);
  const totalPlayerCells = playerShips.reduce((s, sh) => s + sh.size, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, padding: '0 16px' }}>

      {/* Game over banner */}
      {isOver && (
        <div style={{
          width: '100%', maxWidth: 820,
          padding: '20px 24px',
          background: winner === 'player' ? 'rgba(0,176,144,0.1)' : 'rgba(255,64,64,0.1)',
          border: `2px solid ${winner === 'player' ? 'var(--ship-ok)' : 'var(--hit)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          boxShadow: `0 0 32px ${winner === 'player' ? 'rgba(0,176,144,0.2)' : 'rgba(255,64,64,0.2)'}`,
        }}>
          <div>
            <div style={{
              fontFamily: 'Orbitron', fontSize: 24, fontWeight: 900, letterSpacing: 6,
              color: winner === 'player' ? 'var(--ship-ok)' : 'var(--hit)',
            }}>
              {winner === 'player' ? '⚡ VICTORY' : '💀 DEFEAT'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 6, letterSpacing: 2 }}>
              {winner === 'player'
                ? `Sunk all enemy ships in ${playerHitsRef.current.length + playerMissesRef.current.length} shots`
                : `AI sunk your fleet in ${aiHitsRef.current.length + aiMissesRef.current.length} shots`
              }
              {' · '}DIFFICULTY: {difficulty?.toUpperCase()}
            </div>
          </div>
          <button
            onClick={onRestart}
            style={{
              background: winner === 'player' ? 'var(--ship-ok)' : 'var(--hit)',
              color: '#000', border: 'none',
              padding: '10px 24px', fontFamily: 'Orbitron',
              fontSize: 12, letterSpacing: 2, cursor: 'pointer',
            }}
          >
            PLAY AGAIN
          </button>
        </div>
      )}

      <div style={statusBar}>
        <span style={{ color: !isOver && turn === 'player' ? 'var(--ship-ok)' : 'var(--dim)' }}>
          PLAYER — {totalPlayerCells - aiHitsRef.current.length} HP
        </span>
        <span style={{ color: 'var(--accent)', fontFamily: 'Orbitron', fontSize: 13, letterSpacing: 3 }}>
          {turn === 'player' ? '▶ YOUR TURN' : turn === 'ai' ? '⟳ AI TURN' : '■ GAME OVER'}
        </span>
        <span style={{ color: !isOver && turn === 'ai' ? 'var(--hit)' : 'var(--dim)' }}>
          AI — {totalAiCells - playerHitsRef.current.length} HP
        </span>
      </div>

      <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Grid
          label="YOUR WATERS"
          cellData={playerDisplay}
          showShips
          lastMove={lastAiMove}
          disabled
        />
        <Grid
          label="ENEMY WATERS"
          cellData={aiDisplay}
          showShips={isOver}
          heatmap={isOver ? null : heatmap}
          showHeat={!isOver && showHeat}
          onCellClick={turn === 'player' ? handlePlayerAttack : null}
          disabled={turn !== 'player'}
        />
      </div>

      {!isOver && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button
            onClick={() => setShowHeat(h => !h)}
            style={{ ...smallBtn, borderColor: showHeat ? 'var(--accent)' : 'var(--border)', color: showHeat ? 'var(--accent)' : 'var(--dim)' }}
          >
            {showHeat ? 'HEAT ON' : 'HEAT OFF'}
          </button>
          <span style={{ color: 'var(--dim)', fontSize: 11 }}>toggle AI probability heatmap</span>
        </div>
      )}

      <div style={{ display: 'flex', gap: 24 }}>
        <ShipStatus label="YOUR FLEET" ships={playerShips} sunk={aiSunkRef.current} />
        <ShipStatus label="ENEMY FLEET" ships={aiShips} sunk={playerSunkRef.current} />
      </div>

      <div ref={logRef} style={logBox}>
        {log.map((l, i) => <div key={i} style={{ marginBottom: 2 }}>{l}</div>)}
      </div>
    </div>
  );
}

function ShipStatus({ label, ships, sunk }) {
  return (
    <div style={{ fontSize: 11, color: 'var(--dim)' }}>
      <div style={{ color: 'var(--accent)', fontFamily: 'Orbitron', marginBottom: 4 }}>{label}</div>
      {ships.map((ship, i) => {
        const gone = sunk.some(s => s.name === ship.name);
        return (
          <div key={i} style={{ color: gone ? 'var(--hit)' : 'var(--ship-ok)', textDecoration: gone ? 'line-through' : 'none' }}>
            {ship.name} ({ship.size})
          </div>
        );
      })}
    </div>
  );
}

function colLabel(c) { return 'ABCDEFGHIJ'[c]; }

const statusBar = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  width: '100%', maxWidth: 820, padding: '8px 16px',
  background: 'var(--surface)', border: '1px solid var(--border)',
  fontFamily: 'Orbitron', fontSize: 12, letterSpacing: 2,
};
const logBox = {
  width: '100%', maxWidth: 820, height: 100, overflowY: 'auto',
  background: 'var(--surface)', border: '1px solid var(--border)',
  padding: '8px 12px', fontSize: 12, color: 'var(--text)', fontFamily: 'Share Tech Mono',
};
const smallBtn = {
  background: 'transparent', border: '1px solid',
  padding: '5px 14px', fontSize: 10, fontFamily: 'Orbitron', letterSpacing: 1, cursor: 'pointer',
};