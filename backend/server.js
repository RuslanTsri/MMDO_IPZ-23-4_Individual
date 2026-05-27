const express = require('express');
const cors = require('cors');
const path = require('path');
const SolverFactory = require('./services/SolverFactory');
const AIService = require('./services/AIService'); // Імпортуй AIService

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

app.post('/api/v1/solve', (req, res) => {
    try {
        const { objective, constraints, method, solveMethod } = req.body;
        const solver = SolverFactory.getSolver(solveMethod, objective, constraints, method === 'min');
        const result = solver.solve();
        res.json({ success: true, data: result });
    } catch (e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

app.post('/api/v1/explain', async (req, res) => {
    try {
        const explanation = await AIService.explain(req.body);
        res.json({ success: true, explanation });
    } catch (e) {
        console.error(e); // Додай лог помилки, щоб бачити, якщо ключ API невірний
        res.status(500).json({ success: false, error: e.message });
    }
});

app.listen(3000, () => console.log('🚀 Server started on port 3000'));