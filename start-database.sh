#!/bin/bash

echo "🚀 Запуск PostgreSQL и Redis в Docker..."
docker-compose up -d

echo "⏳ Ожидание БД..."
sleep 5

echo "✓ База данных запущена!"
echo "  PostgreSQL: localhost:5432"
echo "  Redis: localhost:6379"
