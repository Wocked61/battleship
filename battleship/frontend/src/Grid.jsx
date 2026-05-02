import React from 'react';
import { GRID_SIZE } from './gameUtils';

const COLS = ['A','B','C','D','E','F','G','H','I','J'];

export default function Grid({
  label,
  cellData,
  heatmap,
  onCellClick,
  showShips,
  showHeat,
  disabled,
  lastMove, 
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{
        fontFamily: 'Orbitron',
        fontSize: 11,
        letterSpacing: 4,
        color: 'var(--accent)',
        textTransform: 'uppercase',
        marginBottom: 4,
      }}>{label}</div>

      {/* Column headers */}
      <div style={{ display: 'flex', marginLeft: 24 }}>
        {COLS.map(c => (
          <div key={c} style={headerStyle}>{c}</div>
        ))}
      </div>

      {/* Rows */}
      {Array.from({ length: GRID_SIZE }, (_, r) => (
        <div key={r} style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ ...headerStyle, width: 20 }}>{r + 1}</div>
          {Array.from({ length: GRID_SIZE }, (_, c) => {
            const cell = cellData[r][c];
            const heatVal = heatmap ? heatmap[r * GRID_SIZE + c] : 0;
            const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;

            let bg = 'var(--surface)';
            if (showShips && cell?.ship && !cell?.hit) bg = 'var(--ship)';
            if (cell?.hit) bg = 'var(--hit)';
            if (cell?.miss) bg = 'var(--miss)';

            const heatBg = showHeat && heatVal > 0
              ? `rgba(0, 212, 255, ${heatVal * 0.5})`
              : null;

            return (
              <div
                key={c}
                onClick={() => !disabled && onCellClick && onCellClick(r, c)}
                style={{
                  width: 36, height: 36,
                  border: `1px solid ${isLast ? 'var(--accent)' : 'var(--border)'}`,
                  background: heatBg && !cell?.hit && !cell?.miss ? heatBg : bg,
                  cursor: disabled || !onCellClick ? 'default' : 'crosshair',
                  transition: 'background 0.2s, box-shadow 0.2s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14,
                  boxShadow: isLast ? '0 0 8px var(--accent)' : 'none',
                  position: 'relative',
                }}
              >
                {cell?.hit && <span style={{ color: '#fff', fontWeight: 'bold' }}>✕</span>}
                {cell?.miss && <span style={{ color: 'var(--dim)' }}>·</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const headerStyle = {
  width: 36, height: 20,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 10,
  color: 'var(--dim)',
  fontFamily: 'Share Tech Mono',
};
