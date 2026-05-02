export const GRID_SIZE = 10;
export const SHIPS = [
  { size: 5, name: 'Carrier' },
  { size: 4, name: 'Battleship' },
  { size: 3, name: 'Cruiser' },
  { size: 3, name: 'Submarine' },
  { size: 2, name: 'Destroyer' },
];

export const API = 'http://localhost:8000';

export function emptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

// Returns array of [r,c] cells for a ship placement, or null if invalid
export function shipCells(r, c, size, horizontal, grid) {
  const cells = [];
  for (let i = 0; i < size; i++) {
    const rr = horizontal ? r : r + i;
    const cc = horizontal ? c + i : c;
    if (rr >= GRID_SIZE || cc >= GRID_SIZE) return null;
    if (grid[rr][cc]) return null;
    cells.push([rr, cc]);
  }
  return cells;
}

export function checkSunk(hits, ship) {
  return ship.cells.every(([r, c]) => hits.some(([hr, hc]) => hr === r && hc === c));
}
