const TableauBuilder = require('../models/TableauBuilder');
const SimplexSolver = require('./SimplexSolver');
const GraphicalSolver = require('./GraphicalSolver');
const ArtificialBasisSolver = require('./ArtificialBasisSolver');

class SolverFactory {
    static getSolver(solveMethod, objective, constraints, isMin) {
        switch (solveMethod) {
            case 'm_method':
                const builder = new TableauBuilder(objective, constraints, isMin);
                return new SimplexSolver(builder.build());

            case 'graphical':
                // Жорстка валідація
                if (objective.length !== 2) {
                    throw new Error("Графічний метод підтримує виключно 2 змінні (x1, x2)!");
                }
                return new GraphicalSolver(objective, constraints, isMin); // Підключили клас

            case 'artificial_basis':
                return new ArtificialBasisSolver(objective, constraints, isMin);

            default:
                throw new Error("Невідомий метод розв'язання!");
        }
    }
}

module.exports = SolverFactory;