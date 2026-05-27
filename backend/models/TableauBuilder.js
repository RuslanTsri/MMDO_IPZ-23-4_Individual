const { math, M } = require('../math/mathUtils');

class TableauBuilder {
    constructor(objective, constraints, isMin) {
        this.objective = objective;
        this.constraints = constraints;
        this.isMin = isMin;
        this.varsCount = objective.length;
    }

    build() {
        let basis = [];
        let colNames = [];
        let C = [];

        for (let i = 1; i <= this.varsCount; i++) {
            colNames.push(`x${i}`);
            C.push(math.fraction(this.objective[i - 1]));
        }

        let matrix = [];
        let extraCount = 0;

        this.constraints.forEach((c) => {
            let row = c.coefs.map(val => math.fraction(val));
            if (c.sign === '<=') {
                extraCount++;
                let name = `s${extraCount}`;
                colNames.push(name);
                C.push(math.fraction(0));
                basis.push(name);
            } else if (c.sign === '>=') {
                extraCount++;
                colNames.push(`s${extraCount}`);
                C.push(math.fraction(0));

                extraCount++;
                let artName = `a${extraCount}`;
                colNames.push(artName);
                C.push(this.isMin ? M : math.multiply(M, -1));
                basis.push(artName);
            } else if (c.sign === '=') {
                extraCount++;
                let artName = `a${extraCount}`;
                colNames.push(artName);
                C.push(this.isMin ? M : math.multiply(M, -1));
                basis.push(artName);
            }
            matrix.push(row);
        });

        // Доповнюємо матрицю одиничним базисом
        matrix.forEach((row, i) => {
            while (row.length < C.length) row.push(math.fraction(0));
            let currentBasisName = basis[i];
            let colIndex = colNames.indexOf(currentBasisName);
            row[colIndex] = math.fraction(1);
            if (this.constraints[i].sign === '>=') {
                row[colIndex - 1] = math.fraction(-1);
            }
            row.push(math.fraction(this.constraints[i].rhs));
        });

        return { matrix, basis, colNames, C, isMin: this.isMin };
    }
}

module.exports = TableauBuilder;