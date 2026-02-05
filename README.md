# Conway's Game of Life — API (часть 2 задания)

REST API для хранения карт симулятора Conway's Game of Life на сервере. Соответствует заданию из 12.pdf: использование API для хранения данных на сервере.

## Требования

- Node.js 18+
- npm

## Установка и запуск

```bash
cd "conway game api"
npm install
npm start
```

Сервер по умолчанию: `http://localhost:3000`.

Для разработки с автоперезапуском: `npm run dev`.

## Структура БД (SQLite)

Таблица `maps`:

| Поле       | Тип     | Описание                          |
|-----------|---------|-----------------------------------|
| id        | INTEGER | PK, автоинкремент                 |
| name      | TEXT    | Название карты                    |
| width     | INTEGER | Ширина поля (клеток)              |
| height    | INTEGER | Высота поля (клеток)              |
| cells     | TEXT    | Состояния клеток: строка "010..." (0 — пусто, 1 — живая) |
| created_at| INTEGER | Дата создания (Unix time)         |
| updated_at| INTEGER | Дата изменения (Unix time)        |
| base_map  | INTEGER | ID исходной карты (для копий), NULL |

Файл БД: `data/conway.db` (создаётся автоматически).

## Эндпоинты API

### Обязательный функционал

| Метод   | Путь            | Описание |
|--------|------------------|----------|
| GET    | /api/maps        | Список карт (id, name, width, height, даты) |
| POST   | /api/maps        | Создать карту. Body: `{ "name", "width", "height", "cells"? }` |
| GET    | /api/maps/:id    | Получить карту (включая строку cells) для редактирования |
| PUT    | /api/maps/:id    | Обновить карту (редактирование клеток, имя, размер). Body: `{ "name", "width", "height", "cells" }` — любое подмножество |
| DELETE | /api/maps/:id    | Удалить карту |

### Дополнительно (*)

| Метод   | Путь                  | Описание |
|--------|------------------------|----------|
| GET    | /api/maps/:id/info     | Информация о карте: размер, количество клеток 0 и 1, даты создания/изменения |
| PATCH  | /api/maps/:id/rename  | Переименовать. Body: `{ "name" }` |
| POST   | /api/maps/:id/copy    | Создать копию. Body: `{ "name" }?` — опционально новое имя |
| PATCH  | /api/maps/:id/resize  | Изменить размер. Body: `{ "width", "height" }` |

### Дополнительно (**)

| Метод   | Путь                 | Описание |
|--------|-----------------------|----------|
| GET    | /api/maps/:id/export | Экспорт. По умолчанию JSON. `?format=text` — только текст карты (строки 0/1) |
| POST   | /api/maps/import      | Импорт из текста. Body: `{ "content": "010\n101\n010", "name"?: "Имя" }` |

## Примеры запросов

Создать карту 3×3:

```bash
curl -X POST http://localhost:3000/api/maps \
  -H "Content-Type: application/json" \
  -d '{"name":"Глайдер","width":3,"height":3,"cells":"010101010"}'
```

Получить список:

```bash
curl http://localhost:3000/api/maps
```

Получить карту для редактирования:

```bash
curl http://localhost:3000/api/maps/1
```

Обновить клетки (редактирование):

```bash
curl -X PUT http://localhost:3000/api/maps/1 \
  -H "Content-Type: application/json" \
  -d '{"cells":"111000000"}'
```

Информация о карте:

```bash
curl http://localhost:3000/api/maps/1/info
```

Экспорт в текст:

```bash
curl "http://localhost:3000/api/maps/1/export?format=text"
```

Импорт:

```bash
curl -X POST http://localhost:3000/api/maps/import \
  -H "Content-Type: application/json" \
  -d '{"content":"010\n101\n010","name":"Импорт"}'
```

## Обработка ошибок

- Все маршруты обёрнуты в try-catch.
- Некорректный или несуществующий `id` — 400 или 404.
- Ошибки БД/сервера — 500 с сообщением в JSON.

## Переменные окружения

- `PORT` — порт сервера (по умолчанию 3000).
- `DB_PATH` — путь к файлу SQLite (по умолчанию `data/conway.db`).
