/**
 * REST API для карт Conway's Game of Life.
 * Часть 2 задания: использование API для хранения данных на сервере.
 */
const express = require('express');
const router = express.Router();
const maps = require('../maps');

function parseId(req) {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id) || id < 1) return null;
  return id;
}

// Список карт
router.get('/', (req, res) => {
  try {
    const list = maps.list();
    res.json({ maps: list });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при получении списка карт' });
  }
});

// Одна карта (для редактирования)
router.get('/:id', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const map = maps.get(id);
    if (!map) return res.status(404).json({ error: 'Карта не найдена' });
    res.json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при получении карты' });
  }
});

// Информация о карте (*): размер, кол-во 0/1, даты
router.get('/:id/info', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const info = maps.getInfo(id);
    if (!info) return res.status(404).json({ error: 'Карта не найдена' });
    res.json(info);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при получении информации' });
  }
});

// Экспорт в текстовый вид (**)
router.get('/:id/export', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const data = maps.exportText(id);
    if (!data) return res.status(404).json({ error: 'Карта не найдена' });
    if (req.query.format === 'text') {
      res.type('text/plain; charset=utf-8');
      return res.send(data.content);
    }
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка экспорта' });
  }
});

// Добавление новой карты
router.post('/', (req, res) => {
  try {
    const { name, width, height, cells } = req.body;
    const w = parseInt(width, 10);
    const h = parseInt(height, 10);
    if (Number.isNaN(w) || w < 1 || Number.isNaN(h) || h < 1) {
      return res.status(400).json({ error: 'Укажите width и height (целые числа > 0)' });
    }
    const map = maps.create({ name, width: w, height: h, cells });
    res.status(201).json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при создании карты' });
  }
});

// Импорт из текста (**)
router.post('/import', (req, res) => {
  try {
    const { content, name } = req.body;
    if (!content) return res.status(400).json({ error: 'Укажите content (текст карты)' });
    const map = maps.importFromText(content, name);
    if (!map) return res.status(400).json({ error: 'Не удалось разобрать содержимое' });
    res.status(201).json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка импорта' });
  }
});

// Копия карты (*)
router.post('/:id/copy', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const { name } = req.body || {};
    const map = maps.copy(id, name);
    if (!map) return res.status(404).json({ error: 'Карта не найдена' });
    res.status(201).json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при копировании' });
  }
});

// Редактирование карты (переключение клеток, переименование, изменение размера)
router.put('/:id', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const { name, width, height, cells } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (width !== undefined) updates.width = parseInt(width, 10);
    if (height !== undefined) updates.height = parseInt(height, 10);
    if (cells !== undefined) updates.cells = cells;
    const map = maps.update(id, updates);
    if (!map) return res.status(404).json({ error: 'Карта не найдена' });
    res.json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при обновлении карты' });
  }
});

// Переименование (*)
router.patch('/:id/rename', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const { name } = req.body;
    if (name === undefined) return res.status(400).json({ error: 'Укажите name' });
    const map = maps.rename(id, name);
    if (!map) return res.status(404).json({ error: 'Карта не найдена' });
    res.json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка переименования' });
  }
});

// Изменение размера (*)
router.patch('/:id/resize', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const { width, height } = req.body;
    const w = parseInt(width, 10);
    const h = parseInt(height, 10);
    if (Number.isNaN(w) || w < 1 || Number.isNaN(h) || h < 1) {
      return res.status(400).json({ error: 'Укажите width и height (целые числа > 0)' });
    }
    const map = maps.resize(id, w, h);
    if (!map) return res.status(404).json({ error: 'Карта не найдена' });
    res.json(map);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка изменения размера' });
  }
});

// Удаление карты
router.delete('/:id', (req, res) => {
  try {
    const id = parseId(req);
    if (id === null) return res.status(400).json({ error: 'Некорректный id' });
    const ok = maps.remove(id);
    if (!ok) return res.status(404).json({ error: 'Карта не найдена' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при удалении' });
  }
});

module.exports = router;
