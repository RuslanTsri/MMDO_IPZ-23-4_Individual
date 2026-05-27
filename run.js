const { spawn, exec } = require('child_process');
const path = require('path');
const os = require('os');

console.log('🚀 Запуск бекенду...');

// Запускаємо сервер у папці backend
const backend = spawn('node', ['server.js'], {
    cwd: path.join(__dirname, 'backend'),
    stdio: 'inherit'
});

// Чекаємо 1.5 секунди, щоб сервер встиг піднятися, і відкриваємо фронтенд
setTimeout(() => {
    console.log('🌐 Відкриття клієнтської частини в браузері...');

    // ВАЖЛИВО: Відкриваємо локалхост, а не файл на диску!
    const targetUrl = 'http://localhost:3000';

    let command;
    if (os.platform() === 'win32') {
        command = `start "" "${targetUrl}"`;
    } else if (os.platform() === 'darwin') {
        command = `open "${targetUrl}"`;
    } else {
        command = `xdg-open "${targetUrl}"`;
    }

    exec(command, (err) => {
        if (err) console.error('Помилка при відкритті браузера:', err);
    });
}, 1500);

// Якщо ти закриєш цей скрипт (Ctrl+C), бекенд теж вирубиться
process.on('SIGINT', () => {
    console.log('\nЗупинка сервера...');
    backend.kill();
    process.exit();
});