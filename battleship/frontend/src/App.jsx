import React, { useState } from 'react';
import PlacementPhase from './PlacementPhase';
import BattlePhase from './BattlePhase';
import { API, SHIPS } from './gameUtils';

const DIFFICULTIES = [
  {
    id: 'easy',
    label: 'EASY',
    sub: 'Random targeting',
    desc: 'The AI fires blindly with no strategy. Flat heatmap — every cell is equally likely.',
    color: 'var(--ship-ok)',
  },
  {
    id: 'medium',
    label: 'MEDIUM',
    sub: 'Probability heatmap',
    desc: 'The AI calculates where ships can fit and targets the most probable cells. Focuses adjacent cells after a hit.',
    color: 'var(--accent)',
  },
  {
    id: 'hard',
    label: 'HARD',
    sub: 'Parity + directional targeting',
    desc: 'Uses parity optimization to halve the search space, then locks onto ship orientation after consecutive hits.',
    color: 'var(--hit)',
  },
];

export default function App() {
  const [phase, setPhase]         = useState('difficulty');
  const [difficulty, setDifficulty] = useState(null);
  const [playerShips, setPlayerShips] = useState([]);
  const [aiShips, setAiShips]     = useState([]);
  const [winner, setWinner]       = useState(null);

  async function handlePlacementReady(placed) {
    const res = await fetch(`${API}/place-ships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty }),
    });
    const data = await res.json();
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
    setPhase('difficulty');
    setDifficulty(null);
    setPlayerShips([]);
    setAiShips([]);
    setWinner(null);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 16px', gap: 24 }}>
      {/* Header */}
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

      {phase === 'difficulty' && (
        <DifficultySelect onSelect={(d) => { setDifficulty(d); setPhase('placement'); }} />
      )}

      {phase === 'placement' && (
        <PlacementPhase onReady={handlePlacementReady} />
      )}

      {phase === 'battle' && (
        <BattlePhase
          playerShips={playerShips}
          aiShips={aiShips}
          difficulty={difficulty}
          onGameOver={handleGameOver}
        />
      )}

      {phase === 'over' && (
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
          <div style={{ fontFamily: 'Orbitron', fontSize: 13, letterSpacing: 4, color: 'var(--dim)' }}>
            DIFFICULTY: {difficulty?.toUpperCase()}
          </div>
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

function DifficultySelect({ onSelect }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32, marginTop: 16 }}>
      <div style={{ fontFamily: 'Orbitron', fontSize: 14, letterSpacing: 6, color: 'var(--dim)' }}>
        SELECT DIFFICULTY
      </div>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
        {DIFFICULTIES.map(d => (
          <div
            key={d.id}
            onClick={() => onSelect(d.id)}
            onMouseEnter={() => setHovered(d.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              width: 220,
              padding: '28px 24px',
              border: `2px solid ${hovered === d.id ? d.color : 'var(--border)'}`,
              background: hovered === d.id ? 'var(--surface)' : 'transparent',
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: hovered === d.id ? `0 0 24px ${d.color}33` : 'none',
              display: 'flex', flexDirection: 'column', gap: 12,
            }}
          >
            <div style={{
              fontFamily: 'Orbitron', fontSize: 20, fontWeight: 900,
              color: d.color, letterSpacing: 4,
            }}>
              {d.label}
            </div>
            <div style={{ fontSize: 11, color: 'var(--accent)', letterSpacing: 2, fontFamily: 'Orbitron' }}>
              {d.sub}
            </div>
            <div style={{ fontSize: 11, color: 'var(--dim)', lineHeight: 1.6 }}>
              {d.desc}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}