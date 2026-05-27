@echo off
chcp 65001 > nul
title Запуск Курсової Роботи - ММДО
cd /d "%~dp0"

echo =========================================
echo    АВТОМАТИЧНИЙ ЗАПУСК ПРОЄКТУ (ММДО)
echo =========================================
echo.

echo [1/2] Запускаю локальний сервер (Backend)...
cd backend
start /b node server.js
cd ..

timeout /t 2 /nobreak > nul

echo [2/2] Відкриваю інтерфейс у браузері (Frontend)...
:: ЗМІНЕНО: Тепер відкриваємо локалхост, а не файл
start "" "http://localhost:3000"

echo.
echo Всі системи працюють!
echo Для зупинки сервера просто закрий це вікно.
pause > nul