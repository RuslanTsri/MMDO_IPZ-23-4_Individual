require('dotenv').config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

class AIService {
    static async explain(data) {
        const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash" });

        const prompt = `
            Ти професор математичних методів дослідження операцій. 
            Користувач розв'язав задачу лінійного програмування.
            Ось фінальний результат Z: ${data.objectiveValue}.
            Ось остання (оптимальна) симплекс-таблиця: ${JSON.stringify(data.finalIteration)}.
            
            Поясни розв'язання, імітуючи стиль академічної системи.
            
            ВАЖЛИВІ ПРАВИЛА ФОРМАТУВАННЯ (LaTeX):
            - Використовуй формат LaTeX для ВСІХ математичних формул, змінних та значень.
            - Для вбудованих у текст формул використовуй одинарні долари, наприклад: $x_1 = 5$.
            - Для виділених формул з нового рядка використовуй подвійні долари, наприклад: $$Z_{max} = 10$$
            - Не використовуй Markdown таблиці.
            - Структуруй відповідь нумерованим списком.
            
            План відповіді:
            1. Проаналізуй фінальну таблицю: які змінні стали базисними і які їх значення?
            2. Поясни значення оптимального плану (Z). Що він означає з економічної точки зору (мінімізація витрат/максимізація прибутку)?
            3. Зроби загальний висновок по задачі.
        `;

        try {
            const result = await model.generateContent(prompt);
            return result.response.text();
        } catch (error) {
            console.error("Помилка генерації AI:", error);
            throw new Error("Не вдалося отримати пояснення від моделі.");
        }
    }
}

module.exports = AIService;