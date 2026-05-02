import React, { useState } from 'react';
import PlacementPhase from './PlacementPhase';
import BattlePhase from './BattlePhase';
import { API, SHIPS } from './gameUtils';

export default function App() {
  const [phase, setPhase] = useState('placement');
  const [playerShips, setPlayerShips] = useState([]);
  const [aiShips, setAiShips] = useState([]);
  const [winner, setWinner] = useState(null);

  async function handlePlacementReady(placed) {
    const res = await fetch(`${API}/place-ships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    // Backend returns {size, cells} with no name
    const namedPlacements = data.placements.map((p, i) => ({ ...p, name: SHIPS[i].name }));
    setPlayerShips(placed);
    setAiShips(namedPlacements);
    setPhase('battle');
  }

  function handleGameOver(w) {
    setWinner(w);
    setPhase('over');
  }

  function handleRestart() {
    setPhase('placement');
    setPlayerShips([]);
    setAiShips([]);
    setWinner(null);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 16px', gap: 24 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontFamily: 'Orbitron', fontSize: 32, fontWeight: 900,
          letterSpacing: 10, color: 'var(--accent)',
          textShadow: '0 0 30px rgba(0,212,255,0.5)',
        }}>
          THE FLEET
        </div>
        <div style={{ fontSize: 11, letterSpacing: 4, color: 'var(--dim)', marginTop: 4 }}>
          PROBABILITY-DRIVEN NAVAL COMBAT
        </div>
      </div>

      {phase === 'placement' && <PlacementPhase onReady={handlePlacementReady} />}

      {phase === 'battle' && (
        <BattlePhase playerShips={playerShips} aiShips={aiShips} onGameOver={handleGameOver} />
        )}

      {phase === 'over' && (
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
          <div style={{
            fontFamily: 'Orbitron', fontSize: 28, fontWeight: 900,
            color: winner === 'player' ? 'var(--ship-ok)' : 'var(--hit)',
            textShadow: `0 0 30px ${winner === 'player' ? 'rgba(0,176,144,0.5)' : 'rgba(255,64,64,0.5)'}`,
          }}>
            {winner === 'player' ? '⚡ VICTORY' : '💀 DEFEAT'}
          </div>
          <button
            onClick={handleRestart}
            style={{
              background: 'var(--accent)', color: '#000', border: 'none',
              padding: '12px 32px', fontFamily: 'Orbitron', fontSize: 13,
              letterSpacing: 2, cursor: 'pointer',
            }}
          >
            PLAY AGAIN
          </button>
        </div>
      )}
    </div>
  );
}