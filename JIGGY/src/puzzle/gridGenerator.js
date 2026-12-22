export function generatePuzzleGrid(rows, cols) {
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ top: 0, right: 0, bottom: 0, left: 0 }))
  );

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r < rows - 1) {
        const edge = Math.random() > 0.5 ? 1 : -1;
        grid[r][c].bottom = edge;
        grid[r + 1][c].top = -edge;
      }
      if (c < cols - 1) {
        const edge = Math.random() > 0.5 ? 1 : -1;
        grid[r][c].right = edge;
        grid[r][c + 1].left = -edge;
      }
    }
  }

  return grid;
}
