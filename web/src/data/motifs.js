// Decorative motifs drawn on a cell grid, the way ikat and beadwork patterns are built:
// stepped diamonds, sawtooth edges and flat colour blocks. They are interpretations, not tribal emblems.

const COLORS = { m: '#761C19', d: '#581714', c: '#F1E2D0', g: '#D9A441', k: '#2A1410' };

function emptyGrid(width, height, fill = null) {
  return Array.from({ length: height }, () => Array(width).fill(fill));
}

// Turns a grid of colour keys into SVG text. Neighbouring cells of one colour become a single rect.
function gridToSvg(grid, cell) {
  const height = grid.length;
  const width = grid[0].length;
  let rects = '';

  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width) {
      const key = grid[y][x];
      if (!key) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < width && grid[y][x + run] === key) run++;
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${COLORS[key]}"/>`;
      x += run;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * cell}" height="${height * cell}" shape-rendering="crispEdges">${rects}</svg>`;
}

function toDataUri(svg) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Dogtooth edge used on every thin border: gold line, two offset rows of teeth, gold line.
function dogtoothRow(index, position, base) {
  if (index === 0 || index === 3) return 'g';
  return position % 2 === index - 1 ? 'c' : base;
}

// Wide border tile: serrated edges around a chain of stepped diamonds.
function bandGrid() {
  const size = 15;
  const grid = emptyGrid(size, size, 'd');

  for (let x = 0; x < size; x++) {
    grid[0][x] = 'g';
    grid[size - 1][x] = 'g';
    if (x % 2 === 0) {
      grid[1][x] = 'c';
      grid[size - 2][x] = 'c';
    }
  }

  const center = 7;
  const rings = ['k', 'g', 'c', 'm', 'c'];
  for (let y = 3; y <= 11; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.abs(x - center) + Math.abs(y - center);
      if (distance <= 4) grid[y][x] = rings[distance];
    }
  }

  // Small stepped links that join one diamond to the next.
  for (const x of [0, size - 1]) {
    grid[6][x] = 'c';
    grid[7][x] = 'g';
    grid[8][x] = 'c';
  }
  return grid;
}

// Thin border tile: the dogtooth edge on its own.
function thinBandGrid() {
  const width = 8;
  const grid = emptyGrid(width, 4, 'd');
  for (let row = 0; row < 4; row++) {
    for (let x = 0; x < width; x++) grid[row][x] = dogtoothRow(row, x, 'd');
  }
  return grid;
}

// Corner piece: a quarter of a stepped diamond medallion with a thin border running out along both edges.
function cornerGrid() {
  const width = 56;
  const height = 40;
  const grid = emptyGrid(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y < 4) grid[y][x] = dogtoothRow(y, x, 'm');
      if (x < 4) grid[y][x] = dogtoothRow(x, y, 'm');
    }
  }

  // Colour by stepped distance from the corner. A null entry is a sawtooth ring: cream and maroon alternate.
  const ringColors = ['g', 'g', 'k', 'k', 'c', 'c', 'm', 'm', 'g', null, 'm', 'k', 'k', 'c', 'm', null, 'm', 'g', 'k', 'c'];
  for (let y = 0; y < ringColors.length; y++) {
    for (let x = 0; x < ringColors.length; x++) {
      const distance = x + y;
      if (distance >= ringColors.length) continue;
      grid[y][x] = ringColors[distance] || (x % 2 === 0 ? 'c' : 'm');
    }
  }
  return grid;
}

// Small stepped diamond for beside section titles.
function diamondGrid() {
  const grid = emptyGrid(9, 9);
  const rings = ['g', 'm', 'c', 'm', 'g'];
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      const distance = Math.abs(x - 4) + Math.abs(y - 4);
      if (distance <= 4) grid[y][x] = rings[4 - distance];
    }
  }
  return grid;
}

export const BAND = { image: toDataUri(gridToSvg(bandGrid(), 2)), tile: 15 * 2, height: 15 * 2 };
export const THIN_BAND = { image: toDataUri(gridToSvg(thinBandGrid(), 3)), tile: 8 * 3, height: 4 * 3 };
export const CORNER_SVG = `data:image/svg+xml,${encodeURIComponent(gridToSvg(cornerGrid(), 4))}`;
export const DIAMOND_SVG = `data:image/svg+xml,${encodeURIComponent(gridToSvg(diamondGrid(), 3))}`;
