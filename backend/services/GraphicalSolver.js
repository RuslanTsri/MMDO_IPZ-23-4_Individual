const { math } = require('../math/mathUtils'); // Підключаємо математичний рушій

class GraphicalSolver {
    constructor(objective, constraints, isMin) {
        this.objective = objective;
        this.constraints = constraints;
        this.isMin = isMin;
    }

    solve() {
        const lines = this.getLines();
        const intersections = this.findIntersections(lines);
        const feasibleRegion = this.filterFeasiblePoints(intersections);

        if (feasibleRegion.length === 0) {
            return { status: "Задача не має допустимих розв'язків (область порожня)", type: "graphical" };
        }

        let bestPoint = null;
        let bestZ = this.isMin ? Infinity : -Infinity;

        const evaluatedPoints = feasibleRegion.map(p => {
            const z = this.objective[0] * p.x + this.objective[1] * p.y;
            if (this.isMin ? (z < bestZ) : (z > bestZ)) {
                bestZ = z;
                bestPoint = { ...p, z };
            }
            return { ...p, z };
        });

        const sortedPolygon = this.sortPointsClockwise(feasibleRegion);

        return {
            status: "Оптимальний план знайдено",
            type: "graphical",
            objectiveValue: this.round(bestZ),
            objectiveFrac: this.getFractionString(bestZ), // Зберігаємо дріб для Z
            bestPoint: {
                x: this.round(bestPoint.x),
                y: this.round(bestPoint.y),
                xFrac: this.getFractionString(bestPoint.x), // Дріб для X
                yFrac: this.getFractionString(bestPoint.y)  // Дріб для Y
            },
            polygon: sortedPolygon.map(p => ({ x: this.round(p.x), y: this.round(p.y) })), // Для графіка потрібні звичайні числа
            allValidPoints: evaluatedPoints.map(p => ({
                x: this.round(p.x),
                y: this.round(p.y),
                z: this.round(p.z),
                xFrac: this.getFractionString(p.x),
                yFrac: this.getFractionString(p.y),
                zFrac: this.getFractionString(p.z)
            }))
        };
    }

    // --- НОВА ФУНКЦІЯ: Перетворення у простий дріб ---
    getFractionString(num) {
        try {
            const f = math.fraction(num);
            if (f.d === 1) return null; // Якщо число ціле (знаменник 1), дріб не потрібен

            // Захист від похибок рухомої коми (якщо дріб виходить монструозним)
            if (f.d > 1000) {
                const roundedF = math.fraction(this.round(num));
                if (roundedF.d === 1) return null;
                return `${roundedF.s * roundedF.n}/${roundedF.d}`;
            }
            return `${f.s * f.n}/${f.d}`;
        } catch (e) {
            return null;
        }
    }

    getLines() {
        const lines = this.constraints.map(c => ({
            A: c.coefs[0], B: c.coefs[1], C: c.rhs
        }));
        lines.push({ A: 1, B: 0, C: 0 });
        lines.push({ A: 0, B: 1, C: 0 });
        return lines;
    }

    findIntersections(lines) {
        const points = [];
        for (let i = 0; i < lines.length; i++) {
            for (let j = i + 1; j < lines.length; j++) {
                const det = lines[i].A * lines[j].B - lines[j].A * lines[i].B;
                if (det !== 0) {
                    const x = (lines[i].C * lines[j].B - lines[j].C * lines[i].B) / det;
                    const y = (lines[i].A * lines[j].C - lines[j].A * lines[i].C) / det;
                    points.push({ x, y });
                }
            }
        }
        return points;
    }

    filterFeasiblePoints(points) {
        const EPSILON = 1e-6;
        return points.filter(p => {
            if (p.x < -EPSILON || p.y < -EPSILON) return false;
            for (let c of this.constraints) {
                const val = c.coefs[0] * p.x + c.coefs[1] * p.y;
                if (c.sign === '<=' && val > c.rhs + EPSILON) return false;
                if (c.sign === '>=' && val < c.rhs - EPSILON) return false;
                if (c.sign === '=' && Math.abs(val - c.rhs) > EPSILON) return false;
            }
            return true;
        });
    }

    sortPointsClockwise(points) {
        if (points.length < 3) return points;
        const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
        const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;

        return points.slice().sort((a, b) => {
            const angleA = Math.atan2(a.y - cy, a.x - cx);
            const angleB = Math.atan2(b.y - cy, b.x - cx);
            return angleA - angleB;
        });
    }

    round(num) {
        return Math.round(num * 1000) / 1000;
    }
}

module.exports = GraphicalSolver;