const express = require('express');
const cors = require('cors');
const path = require('path');

// Імпортуємо Фабрику (Фабрика сама підтягне потрібні будівельники та солвери)
const SolverFactory = require('./services/SolverFactory');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

app.post('/api/v1/solve', (req, res) => {
    try {
        // Зчитуємо solveMethod з тіла запиту
        const { objective, constraints, method, solveMethod } = req.body;

        // Фабрика створює потрібний екземпляр солвера (SimplexSolver або GraphicalSolver)
        const solver = SolverFactory.getSolver(solveMethod, objective, constraints, method === 'min');

        // Запускаємо обрахунки обраним методом
        const result = solver.solve();

        // Повертаємо результат
        res.json({ success: true, data: result });
    } catch (e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

app.listen(3000, () => console.log('Server started on port 3000'));