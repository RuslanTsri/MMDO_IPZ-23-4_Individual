const { create, all } = require('mathjs');

const math = create(all);
const M = math.fraction(1000000);

module.exports = { math, M };