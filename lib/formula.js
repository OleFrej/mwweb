// Formula parser + molecular weight calculator (port of molecular_weight.py)

function readInt(s, i) {
  let j = i;
  while (j < s.length && s[j] >= "0" && s[j] <= "9") j++;
  return [j > i ? parseInt(s.slice(i, j), 10) : 1, j];
}

function parse(s, i) {
  // Returns [counts, nextIndex]; stops at ')' or end of string.
  const counts = {};
  while (i < s.length) {
    const c = s[i];
    if (c === "(") {
      const [inner, next] = parse(s, i + 1);
      if (next >= s.length || s[next] !== ")") {
        throw new Error(`mismatched parentheses in "${s}"`);
      }
      i = next + 1;
      const [mult, after] = readInt(s, i);
      i = after;
      for (const [el, n] of Object.entries(inner)) {
        counts[el] = (counts[el] || 0) + n * mult;
      }
    } else if (c === ")") {
      return [counts, i];
    } else if (c >= "A" && c <= "Z") {
      let j = i + 1;
      while (j < s.length && s[j] >= "a" && s[j] <= "z") j++;
      const elem = s.slice(i, j);
      const [n, after] = readInt(s, j);
      counts[elem] = (counts[elem] || 0) + n;
      i = after;
    } else {
      throw new Error(`unexpected character '${c}' in "${s}"`);
    }
  }
  return [counts, i];
}

function parseFormula(formula) {
  // '.' separates parts (hydrates: CuSO4.5H2O = CuSO4 + 5 x H2O);
  // a leading number on a part multiplies the whole part.
  const total = {};
  for (const part of formula.split(".")) {
    if (!part) throw new Error(`empty segment in formula "${formula}"`);
    const [mult, start] = readInt(part, 0);
    const [counts, end] = parse(part, start);
    if (end !== part.length) throw new Error(`could not parse formula "${formula}"`);
    for (const [el, n] of Object.entries(counts)) {
      total[el] = (total[el] || 0) + n * mult;
    }
  }
  if (Object.keys(total).length === 0) {
    throw new Error(`could not parse formula "${formula}"`);
  }
  return total;
}

function molecularWeight(formula, weights) {
  const counts = parseFormula(formula);
  const unknown = Object.keys(counts).filter((el) => !(el in weights));
  if (unknown.length) {
    throw new Error(`unknown element(s): ${unknown.join(", ")}`);
  }
  const breakdown = Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([el, n]) => ({ element: el, count: n, weight: weights[el], subtotal: weights[el] * n }));
  const total = breakdown.reduce((sum, b) => sum + b.subtotal, 0);
  return { formula, total, breakdown };
}

module.exports = { parseFormula, molecularWeight };
