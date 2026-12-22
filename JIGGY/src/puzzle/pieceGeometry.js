import * as THREE from 'three';

function traceEdge(shape, x1, y1, x2, y2, type, size) {
  if (type === 0) {
    shape.lineTo(x2, y2);
    return;
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;

  const nx = uy * type;
  const ny = -ux * type;

  const p = (t, n = 0) => [
    x1 + dx * t + nx * size * n,
    y1 + dy * t + ny * size * n,
  ];

  const [nx1, ny1] = p(0.35, 0);
  shape.lineTo(nx1, ny1);

  const [c1x, c1y] = p(0.38, 0.07);
  const [c2x, c2y] = p(0.28, 0.17);
  const [t1x, t1y] = p(0.38, 0.24);
  shape.bezierCurveTo(c1x, c1y, c2x, c2y, t1x, t1y);

  const [c3x, c3y] = p(0.45, 0.3);
  const [c4x, c4y] = p(0.55, 0.3);
  const [t2x, t2y] = p(0.62, 0.24);
  shape.bezierCurveTo(c3x, c3y, c4x, c4y, t2x, t2y);

  const [c5x, c5y] = p(0.72, 0.17);
  const [c6x, c6y] = p(0.62, 0.07);
  const [nx2, ny2] = p(0.65, 0);
  shape.bezierCurveTo(c5x, c5y, c6x, c6y, nx2, ny2);

  shape.lineTo(x2, y2);
}

export function createPieceGeometry(edges, size = 1, depth = 0.1) {
  const half = size / 2;
  const shape = new THREE.Shape();

  shape.moveTo(-half, half);
  traceEdge(shape, -half, half, half, half, edges.top, size);
  traceEdge(shape, half, half, half, -half, edges.right, size);
  traceEdge(shape, half, -half, -half, -half, edges.bottom, size);
  traceEdge(shape, -half, -half, -half, half, edges.left, size);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 20,
  });

  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function applyPuzzleUVs(geometry, row, col, rows, cols, size = 1) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const totalWidth = cols * size;
  const totalHeight = rows * size;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);

    const wx = col * size + lx + size / 2;
    const wy = (rows - 1 - row) * size + ly + size / 2;

    uv.setXY(i, wx / totalWidth, wy / totalHeight);
  }

  uv.needsUpdate = true;
}
