const { math } = require('../math/mathUtils');

class ArtificialBasisSolver {
    constructor(objective, constraints, isMin) {
        this.origObj = objective;
        this.constraints = constraints;
        this.isMin = isMin;
        this.iterations = [];
        this.stepCounter = 1;
    }

    solve() {
        let varsCount = this.origObj.length;
        let colNames = [];
        let cPhase1 = []; // Цільова функція для Фази 1
        let cPhase2 = []; // Цільова функція для Фази 2

        // Оригінальні змінні
        for (let i = 1; i <= varsCount; i++) {
            colNames.push(`x${i}`);
            cPhase1.push(math.fraction(0));
            cPhase2.push(math.fraction(this.origObj[i - 1]));
        }

        let matrix = [];
        let basis = [];
        let artificialCols = [];
        let sCount = 0;
        let aCount = 0;

        // Побудова обмежень та додавання змінних
        this.constraints.forEach(c => {
            let row = c.coefs.map(v => math.fraction(v));
            if (c.sign === '<=') {
                sCount++;
                let sName = `s${sCount}`;
                colNames.push(sName);
                cPhase1.push(math.fraction(0));
                cPhase2.push(math.fraction(0));
                basis.push(sName);
            } else if (c.sign === '>=') {
                sCount++;
                colNames.push(`s${sCount}`);
                cPhase1.push(math.fraction(0));
                cPhase2.push(math.fraction(0));

                aCount++;
                let aName = `a${aCount}`;
                colNames.push(aName);
                cPhase1.push(math.fraction(1)); // Штраф для Фази 1 (мінімізація)
                cPhase2.push(math.fraction(0));
                basis.push(aName);
                artificialCols.push(aName);
            } else if (c.sign === '=') {
                aCount++;
                let aName = `a${aCount}`;
                colNames.push(aName);
                cPhase1.push(math.fraction(1));
                cPhase2.push(math.fraction(0));
                basis.push(aName);
                artificialCols.push(aName);
            }
            matrix.push(row);
        });

        // Формування одиничної матриці базису
        matrix.forEach((row, i) => {
            while (row.length < colNames.length) row.push(math.fraction(0));
            let basisVar = basis[i];
            let idx = colNames.indexOf(basisVar);
            row[idx] = math.fraction(1);
            if (this.constraints[i].sign === '>=') {
                row[idx - 1] = math.fraction(-1); // Віднімаємо додаткову змінну
            }
            row.push(math.fraction(this.constraints[i].rhs));
        });

        let state = { matrix, basis, colNames, C: cPhase1, isMin: true }; // Фаза 1 завжди мінімізація

        if (artificialCols.length > 0) {
            // --- ФАЗА 1 ---
            let zRow1 = this.calcZRow(state);
            this.saveIteration(state, zRow1, "ФАЗА 1: Початкова таблиця (пошук базису)");
            state = this.runSimplexLoop(state, "Фаза 1", []);

            if (!state.optimal) return this.formatResult("Задача не має обмеженого розв'язку (Фаза 1)");

            // Перевіряємо, чи зійшлися штучні змінні до нуля (W = 0)
            let wVal = this.calcObjectiveValue(state);
            if (math.larger(math.abs(wVal), 1e-6)) {
                return this.formatResult("Задача не має допустимих розв'язків (система обмежень суперечлива)");
            }

            // Перехід до Фази 2: змінюємо цільову функцію на оригінальну
            state.C = cPhase2;
            state.isMin = this.isMin;
        } else {
            // Якщо штучних змінних немає, одразу йдемо на Фазу 2
            state.C = cPhase2;
            state.isMin = this.isMin;
        }

        // --- ФАЗА 2 ---
        let zRow2 = this.calcZRow(state);
        this.saveIteration(state, zRow2, "ФАЗА 2: Оптимізація цільової функції (Z)");

        // Передаємо artificialCols, щоб алгоритм ігнорував їх і вони не повернулися в базис
        state = this.runSimplexLoop(state, "Фаза 2", artificialCols);

        if (!state.optimal) return this.formatResult("Задача не має обмеженого розв'язку (Фаза 2)");

        let zFinal = this.calcObjectiveValue(state);

        return {
            status: "Оптимальний план знайдено (Двофазний метод)",
            objectiveValue: this.formatFraction(zFinal),
            iterations: this.iterations
        };
    }

    calcObjectiveValue(state) {
        return state.matrix.map((r, i) => {
            let c_basis = state.C[state.colNames.indexOf(state.basis[i])];
            return math.multiply(c_basis, r[r.length - 1]);
        }).reduce((a, b) => math.add(a, b), math.fraction(0));
    }

    calcZRow(state) {
        let zRow = [];
        let numCols = state.matrix[0].length;
        for (let j = 0; j < numCols; j++) {
            let sum = math.fraction(0);
            for (let i = 0; i < state.basis.length; i++) {
                let cBasis = state.C[state.colNames.indexOf(state.basis[i])];
                sum = math.add(sum, math.multiply(cBasis, state.matrix[i][j]));
            }
            if (j < numCols - 1) {
                zRow.push(math.subtract(sum, state.C[j]));
            } else {
                zRow.push(sum);
            }
        }
        return zRow;
    }

    runSimplexLoop(state, phaseName, skipCols) {
        let maxIter = 20;
        let iter = 1;
        while (iter <= maxIter) {
            let zRow = this.calcZRow(state);
            let pivotCol = this.findPivotCol(zRow, state.isMin, skipCols, state.colNames);

            if (pivotCol === -1) {
                state.optimal = true;
                return state;
            }

            let pivotRow = this.findPivotRow(state.matrix, pivotCol);
            if (pivotRow === -1) {
                state.optimal = false;
                return state;
            }

            state.matrix = this.pivot(state.matrix, pivotRow, pivotCol);
            state.basis[pivotRow] = state.colNames[pivotCol];

            let newZRow = this.calcZRow(state);
            this.saveIteration(state, newZRow, `${phaseName}: Ітерація ${iter} (Введення ${state.colNames[pivotCol]})`);
            iter++;
        }
        state.optimal = false;
        return state;
    }

    findPivotCol(zRow, isMin, skipCols, colNames) {
        let pivotCol = -1;
        let bestDelta = math.fraction(0);
        for (let i = 0; i < zRow.length - 1; i++) {
            // Блокуємо повернення штучних змінних в базис на Другій фазі
            if (skipCols.includes(colNames[i])) continue;

            if (isMin) {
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

    findPivotRow(matrix, pivotCol) {
        let pivotRow = -1;
        let minRatio = null;
        for (let i = 0; i < matrix.length; i++) {
            let val = matrix[i][pivotCol];
            if (math.larger(val, 0)) {
                let b = matrix[i][matrix[i].length - 1];
                let ratio = math.divide(b, val);
                if (minRatio === null || math.smaller(ratio, minRatio)) {
                    minRatio = ratio;
                    pivotRow = i;
                }
            }
        }
        return pivotRow;
    }

    pivot(matrix, row, col) {
        let nextM = matrix.map(r => r.map(c => math.fraction(c)));
        let pVal = nextM[row][col];
        for (let j = 0; j < nextM[row].length; j++) nextM[row][j] = math.divide(nextM[row][j], pVal);
        for (let i = 0; i < nextM.length; i++) {
            if (i !== row) {
                let f = nextM[i][col];
                for (let j = 0; j < nextM[i].length; j++) {
                    nextM[i][j] = math.subtract(nextM[i][j], math.multiply(f, nextM[row][j]));
                }
            }
        }
        return nextM;
    }

    formatFraction(frac) {
        if (frac.d === 1) return (frac.n * frac.s).toString();
        return `${frac.n * frac.s}/${frac.d}`;
    }

    saveIteration(state, zRow, type) {
        let rows = state.matrix.map((r, i) => [state.basis[i], ...r.map(v => this.formatFraction(v))]);
        rows.push(["Δ", ...zRow.map(v => this.formatFraction(v))]);
        this.iterations.push({
            step: this.stepCounter++,
            type: type,
            rows: [["Базис", ...state.colNames, "b"], ...rows]
        });
    }

    formatResult(status) {
        return { status: status, iterations: this.iterations };
    }
}

module.exports = ArtificialBasisSolver;