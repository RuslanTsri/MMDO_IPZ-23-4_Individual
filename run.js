const { spawn, exec } = require('child_process');
const path = require('path');
const os = require('os');

console.log('🚀 Запуск бекенду...');


const backend = spawn('node', ['server.js'], {
    cwd: path.join(__dirname, 'backend'),
    stdio: 'inherit'
});


setTimeout(() => {
    console.log('🌐 Відкриття клієнтської частини в браузері...');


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


process.on('SIGINT', () => {
    console.log('\nЗупинка сервера...');
    backend.kill();
    process.exit();
});