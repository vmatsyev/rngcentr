# Construction Aggregator - Система Регистрации и Аутентификации

Полная реализация системы регистрации пользователей, аутентификации и восстановления пароля.

## 🛠️ Технологический Стек

- **Backend**: NestJS + TypeScript + Passport
- **Frontend**: Next.js + React + TypeScript
- **Database**: PostgreSQL
- **Cache**: Redis
- **Authentication**: JWT (Access + Refresh tokens)

## 📋 Функциональность

✅ Регистрация пользователей (Заказчик/Исполнитель)
✅ Вход в систему
✅ Выход из системы
✅ Обновление Access Token
✅ Верификация Email
✅ Забыли пароль
✅ Сброс пароля
✅ Изменение пароля

## 🚀 Быстрый Старт

### 1. Требования

- Node.js >= 18
- npm >= 9
- Docker и Docker Compose
- Git

### 2. Установка

```bash
# Клонирование репозитория
git clone <repository-url>
cd construction-aggregator

# Установка зависимостей
./install-dependencies.sh

# Или вручную:
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### 3. Запуск БД

```bash
# Запуск PostgreSQL и Redis
./start-database.sh

# Проверка статуса
docker-compose ps
```

### 4. Конфигурация

```bash
# Backend .env (файл создан автоматически)
cd backend
cat .env

# Обновите JWT_ACCESS_SECRET и JWT_REFRESH_SECRET
# Обновите SMTP_* переменные для отправки email
```

### 5. Запуск Backend

```bash
cd backend

# Development режим с hot-reload
npm run dev

# Или production
npm run build
npm run start

# Swagger документация будет на: http://localhost:3000/api/docs
```

### 6. Запуск Frontend

```bash
cd frontend

# Development режим
npm run dev

# Или production
npm run build
npm run start

# Frontend будет на: http://localhost:3001
```

## 📁 Структура Проекта

```
construction-aggregator/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── guards/
│   │   │   │   ├── strategies/
│   │   │   │   ├── decorators/
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   └── auth.module.ts
│   │   │   └── users/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env
│
├── frontend/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── forgot-password/
│   │   │   └── reset-password/
│   │   ├── types/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.local
│
├── docker-compose.yml
├── install-dependencies.sh
├── start-database.sh
└── stop-database.sh
```

## 🔐 API Endpoints

### Аутентификация

```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
GET  /api/v1/auth/verify-email/:token
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
```

## 🔑 Переменные Окружения

### Backend (.env)

```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/construction_db
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres123
DB_DATABASE=construction_db

# JWT
JWT_ACCESS_SECRET=your_super_secret_access_key_minimum_32_chars
JWT_REFRESH_SECRET=your_super_secret_refresh_key_minimum_32_chars

# URLs
FRONTEND_URL=http://localhost:3001
BACKEND_URL=http://localhost:3000

# Email (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@construction-aggregator.com
```

### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## 📧 Отправка Email (Gmail)

1. Включить 2FA на Google аккаунте
2. Создать App Password: https://myaccount.google.com/apppasswords
3. Использовать App Password в SMTP_PASS

## 🔐 Требования к Паролю

- Минимум 8 символов
- Содержит заглавную букву (A-Z)
- Содержит строчную букву (a-z)
- Содержит цифру (0-9)
- Содержит спецсимвол (@$!%*?&)

Пример: `Password123!`

## 🧪 Тестирование API

### Регистрация

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123!",
    "confirmPassword": "Password123!",
    "role": "customer"
  }'
```

### Вход

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123!"
  }'
```

### Сброс пароля

```bash
# Шаг 1: Запрос
curl -X POST http://localhost:3000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Шаг 2: Сброс (используя токен из email)
curl -X POST http://localhost:3000/api/v1/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "token_from_email",
    "newPassword": "NewPassword123!",
    "confirmPassword": "NewPassword123!"
  }'
```

## 🛑 Остановка

```bash
# Остановить БД
./stop-database.sh

# Остановить Backend (Ctrl+C в терминале)
# Остановить Frontend (Ctrl+C в терминале)
```

## 📚 Документация

- Swagger API: http://localhost:3000/api/docs
- Frontend: http://localhost:3001

## 🐛 Troubleshooting

### PostgreSQL не подключается

```bash
# Проверить статус
docker-compose ps

# Перезагрузить
./stop-database.sh
./start-database.sh
```

### Port уже в использовании

```bash
# Изменить порты в docker-compose.yml
# Или остановить другой процесс
lsof -i :5432  # Найти процесс на порту
kill -9 <PID>
```

### Очистить БД

```bash
docker-compose down -v  # -v удаляет volumes
./start-database.sh
```

## 📝 Лицензия

MIT

## 👥 Автор

Construction Aggregator Team
