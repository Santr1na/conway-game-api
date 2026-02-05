/**
 * Сервер API для Conway's Game of Life (часть 2 задания).
 * Хранение карт на сервере через REST API и SQLite.
 */
const express = require('express');
const mapsRouter = require('./routes/maps');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.text({ type: 'text/plain', limit: '10mb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'conway-game-api' });
});

app.use('/api/maps', mapsRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
  console.log(`Conway Game API: http://localhost:${PORT}`);
  console.log('  GET  /api/maps         — список карт');
  console.log('  GET  /api/maps/:id     — карта для редактирования');
  console.log('  GET  /api/maps/:id/info — информация о карте');
  console.log('  GET  /api/maps/:id/export — экспорт в текст');
  console.log('  POST /api/maps         — создать карту');
  console.log('  POST /api/maps/import  — импорт из текста');
  console.log('  POST /api/maps/:id/copy — копия карты');
  console.log('  PUT  /api/maps/:id     — обновить карту');
  console.log('  PATCH /api/maps/:id/rename — переименовать');
  console.log('  PATCH /api/maps/:id/resize — изменить размер');
  console.log('  DELETE /api/maps/:id  — удалить карту');
});
