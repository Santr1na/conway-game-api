/**
 * Логика работы с картами: CRUD, копирование, изменение размера, экспорт/импорт.
 */

const { getDb } = require('./db');

function list() {
  const db = getDb();
  const rows = db.prepare(`
    SELECT id, name, width, height, length(cells) as cells_length, created_at, updated_at, base_map
    FROM maps ORDER BY updated_at DESC
  `).all();
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    width: row.width,
    height: row.height,
    created_at: row.created_at,
    updated_at: row.updated_at,
    base_map: row.base_map ?? undefined,
  }));
}

function get(id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM maps WHERE id = ?').get(id);
  if (!row) return null;
  return rowToMap(row);
}

function getInfo(id) {
  const map = get(id);
  if (!map) return null;
  const cells = map.cells || '';
  let alive = 0, dead = 0;
  for (const c of cells) {
    if (c === '1') alive++; else dead++;
  }
  return {
    id: map.id,
    name: map.name,
    width: map.width,
    height: map.height,
    cells_alive: alive,
    cells_dead: dead,
    created_at: map.created_at,
    updated_at: map.updated_at,
    base_map: map.base_map,
  };
}

function rowToMap(row) {
  return {
    id: row.id,
    name: row.name,
    width: row.width,
    height: row.height,
    cells: row.cells,
    created_at: row.created_at,
    updated_at: row.updated_at,
    base_map: row.base_map ?? undefined,
  };
}

function create({ name, width, height, cells, base_map }) {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const expectedLen = width * height;
  let cellStr = (cells || '').replace(/\s/g, '');
  if (cellStr.length !== expectedLen) {
    cellStr = '0'.repeat(expectedLen);
  }
  cellStr = cellStr.replace(/[^01]/g, '0').slice(0, expectedLen).padEnd(expectedLen, '0');

  const baseId = base_map == null ? null : base_map;
  const id = db.prepare(`
    INSERT INTO maps (name, width, height, cells, created_at, updated_at, base_map)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(name || 'Новая карта', width, height, cellStr, now, now, baseId).lastInsertRowid;
  return get(id);
}

function remove(id) {
  const db = getDb();
  const r = db.prepare('DELETE FROM maps WHERE id = ?').run(id);
  return r.changes > 0;
}

function update(id, { name, width, height, cells }) {
  const db = getDb();
  const existing = get(id);
  if (!existing) return null;

  const now = Math.floor(Date.now() / 1000);
  let newName = existing.name;
  let newWidth = existing.width;
  let newHeight = existing.height;
  let newCells = existing.cells;

  if (name !== undefined) newName = String(name);
  if (width !== undefined && width > 0) newWidth = width;
  if (height !== undefined && height > 0) newHeight = height;
  if (cells !== undefined) {
    let cellStr = String(cells).replace(/\s/g, '').replace(/[^01]/g, '0');
    const expected = newWidth * newHeight;
    newCells = cellStr.slice(0, expected).padEnd(expected, '0');
  }

  db.prepare(`
    UPDATE maps SET name = ?, width = ?, height = ?, cells = ?, updated_at = ?
    WHERE id = ?
  `).run(newName, newWidth, newHeight, newCells, now, id);
  return get(id);
}

function rename(id, name) {
  const db = getDb();
  const r = db.prepare('UPDATE maps SET name = ?, updated_at = ? WHERE id = ?')
    .run(String(name), Math.floor(Date.now() / 1000), id);
  return r.changes > 0 ? get(id) : null;
}

function copy(id, newName) {
  const source = get(id);
  if (!source) return null;
  return create({
    name: newName || `${source.name} (копия)`,
    width: source.width,
    height: source.height,
    cells: source.cells,
    base_map: id,
  });
}

function resize(id, newWidth, newHeight) {
  const map = get(id);
  if (!map) return null;
  if (newWidth <= 0 || newHeight <= 0) return null;

  const oldW = map.width;
  const oldH = map.height;
  const oldCells = map.cells || '';
  const newLen = newWidth * newHeight;
  const newCells = [];

  for (let ny = 0; ny < newHeight; ny++) {
    for (let nx = 0; nx < newWidth; nx++) {
      const ox = nx < oldW ? nx : 0;
      const oy = ny < oldH ? ny : 0;
      const idx = oy * oldW + ox;
      newCells.push(oldCells[idx] === '1' ? '1' : '0');
    }
  }
  return update(id, { width: newWidth, height: newHeight, cells: newCells.join('') });
}

function exportText(id) {
  const map = get(id);
  if (!map) return null;
  const lines = [];
  const w = map.width;
  const c = map.cells || '';
  for (let y = 0; y < map.height; y++) {
    lines.push(c.slice(y * w, (y + 1) * w));
  }
  return {
    name: map.name,
    width: map.width,
    height: map.height,
    content: lines.join('\n'),
  };
}

function importFromText(content, name) {
  const lines = String(content).trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return null;
  const height = lines.length;
  const width = Math.max(...lines.map(l => l.length));
  const cells = lines.map(l => l.padEnd(width, '0').replace(/[^01]/g, '0').slice(0, width)).join('');
  return create({ name: name || 'Импортированная карта', width, height, cells });
}

module.exports = {
  list,
  get,
  getInfo,
  create,
  remove,
  update,
  rename,
  copy,
  resize,
  exportText,
  importFromText,
};
