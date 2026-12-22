export const PIECE_ARCHETYPES = [
  // Corners (3)
  { id: 'C1', category: 'Corner', label: '2 Tabs', edges: { top: 0, right: 1, bottom: 1, left: 0 } },
  { id: 'C2', category: 'Corner', label: '1 Tab / 1 Blank', edges: { top: 0, right: 1, bottom: -1, left: 0 } },
  { id: 'C3', category: 'Corner', label: '2 Blanks', edges: { top: 0, right: -1, bottom: -1, left: 0 } },

  // Edges (6)
  { id: 'E1', category: 'Edge', label: '3 Tabs', edges: { top: 0, right: 1, bottom: 1, left: 1 } },
  { id: 'E2', category: 'Edge', label: '2 Tabs / 1 Blank (Adj)', edges: { top: 0, right: 1, bottom: 1, left: -1 } },
  { id: 'E3', category: 'Edge', label: '2 Tabs / 1 Blank (Opp)', edges: { top: 0, right: 1, bottom: -1, left: 1 } },
  { id: 'E4', category: 'Edge', label: '1 Tab / 2 Blanks (Adj)', edges: { top: 0, right: 1, bottom: -1, left: -1 } },
  { id: 'E5', category: 'Edge', label: '1 Tab / 2 Blanks (Opp)', edges: { top: 0, right: -1, bottom: 1, left: -1 } },
  { id: 'E6', category: 'Edge', label: '3 Blanks', edges: { top: 0, right: -1, bottom: -1, left: -1 } },

  // Inner (6)
  { id: 'I1', category: 'Inner', label: '4 Tabs', edges: { top: 1, right: 1, bottom: 1, left: 1 } },
  { id: 'I2', category: 'Inner', label: '3 Tabs / 1 Blank', edges: { top: 1, right: 1, bottom: 1, left: -1 } },
  { id: 'I3', category: 'Inner', label: '2 Tabs / 2 Blanks (Adj)', edges: { top: 1, right: 1, bottom: -1, left: -1 } },
  { id: 'I4', category: 'Inner', label: '2 Tabs / 2 Blanks (Opp)', edges: { top: 1, right: -1, bottom: 1, left: -1 } },
  { id: 'I5', category: 'Inner', label: '1 Tab / 3 Blanks', edges: { top: 1, right: -1, bottom: -1, left: -1 } },
  { id: 'I6', category: 'Inner', label: '4 Blanks', edges: { top: -1, right: -1, bottom: -1, left: -1 } },
];
