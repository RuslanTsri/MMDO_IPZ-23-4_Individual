const { math, M } = require('../math/mathUtils');

class SimplexSolver {
    constructor(model) {
        // Отримуємо підготовлену модель
        this.matrix = model.matrix;
        this.basis = model.basis;
        this.colNames = model.colNames;
        this.C = model.C;
        this.isMin = model.isMin;
        this.iterations = [];
    }

    solve() {
        let zRow = this.calculateZRow();
        this.saveIteration("Початкова симплекс-таблиця", zRow);

        let maxIterations = 20;
        let iter = 1;

        while (iter <= maxIterations) {
            let pivotCol = this.findPivotColumn(zRow);

            if (pivotCol === -1) {
                return this.formatResult("Оптимальний план знайдено");
            }

            let pivotRow = this.findPivotRow(pivotCol);
            if (pivotRow === -1) {
                return this.formatResult("Задача не має обмеженого розв'язку");
            }

            this.pivot(pivotRow, pivotCol);
            this.basis[pivotRow] = this.colNames[pivotCol];

            zRow = this.calculateZRow();
            this.saveIteration(`Ітерація ${iter}: Введення ${this.colNames[pivotCol]}`, zRow);
            iter++;
        }

        return this.formatResult("Перевищено ліміт ітерацій");
    }

    calculateZRow() {
        let zRow = [];
        let numCols = this.matrix[0].length;

        for (let j = 0; j < numCols; j++) {
            let sum = math.fraction(0);
            for (let i = 0; i < this.basis.length; i++) {
                let costInBasis = this.C[this.colNames.indexOf(this.basis[i])];
                sum = math.add(sum, math.multiply(costInBasis, this.matrix[i][j]));
            }

            if (j < numCols - 1) {
                let c_j = this.C[j];
                zRow.push(math.subtract(sum, c_j));
            } else {
                zRow.push(sum);
            }
        }
        return zRow;
    }

    findPivotColumn(zRow) {
        let pivotCol = -1;
        let bestDelta = math.fraction(0);

        for (let i = 0; i < zRow.length - 1; i++) {
            if (this.isMin) {
                if (math.larger(zRow[i], bestDelta)) {
                    bestDelta = zRow[i];
                    pivotCol = i;
                }
            } else {
                if (math.smaller(zRow[i], bestDelta)) {
                    bestDelta = zRow[i];
                    pivotCol = i;
                }
            }
        }
        return pivotCol;
    }

    findPivotRow(pivotCol) {
        let pivotRow = -1;
        let minRatio = null;

        for (let i = 0; i < this.matrix.length; i++) {
            let val = this.matrix[i][pivotCol];
            if (math.larger(val, 0)) {
                let b = this.matrix[i][this.matrix[i].length - 1];
                let ratio = math.divide(b, val);
                if (minRatio === null || math.smaller(ratio, minRatio)) {
                    minRatio = ratio;
                    pivotRow = i;
                }
            }
        }
        return pivotRow;
    }

    pivot(row, col) {
        let pivotVal = this.matrix[row][col];
        let nextMatrix = this.matrix.map(r => r.map(c => math.fraction(c)));

        for (let j = 0; j < nextMatrix[row].length; j++) {
            nextMatrix[row][j] = math.divide(nextMatrix[row][j], pivotVal);
        }

        for (let i = 0; i < nextMatrix.length; i++) {
            if (i !== row) {
                let factor = nextMatrix[i][col];
                for (let j = 0; j < nextMatrix[i].length; j++) {
                    nextMatrix[i][j] = math.subtract(nextMatrix[i][j], math.multiply(factor, nextMatrix[row][j]));
                }
            }
        }
        this.matrix = nextMatrix;
    }

    formatFraction(frac) {
        if (math.largerEq(math.abs(frac), math.divide(M, 2))) {
            return math.larger(frac, 0) ? "M" : "-M";
        }
        if (frac.d === 1) return (frac.n * frac.s).toString();
        return `${frac.n * frac.s}/${frac.d}`;
    }

    saveIteration(type, zRow) {
        let rows = this.matrix.map((r, i) => [this.basis[i], ...r.map(v => this.formatFraction(v))]);
        rows.push(["Δ", ...zRow.map(v => this.formatFraction(v))]);

        this.iterations.push({
            step: this.iterations.length + 1,
            type: type,
            rows: [["Базис", ...this.colNames, "b"], ...rows]
        });
    }

    formatResult(status) {
        let lastIter = this.iterations[this.iterations.length - 1];
        let zVal = lastIter.rows[lastIter.rows.length - 1].slice(-1)[0];

        return {
            status: status,
            objectiveValue: zVal,
            iterations: this.iterations
        };
    }
}

module.exports = SimplexSolver;