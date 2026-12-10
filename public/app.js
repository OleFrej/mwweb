const tableEl = document.getElementById("periodic-table");
const inputEl = document.getElementById("formula-input");
const clearBtn = document.getElementById("clear-btn");
const totalEl = document.getElementById("total");
const breakdownEl = document.getElementById("breakdown");
const errorEl = document.getElementById("error");

let elements = [];
let debounceTimer = null;

// Grid placement: lanthanides/actinides go to the two extra bottom rows.
function cellPosition(el) {
  if (el.number >= 57 && el.number <= 71) return { row: 8, col: el.number - 57 + 3 };
  if (el.number >= 89 && el.number <= 103) return { row: 9, col: el.number - 89 + 3 };
  return { row: el.period, col: el.group };
}

async function loadElements() {
  const res = await fetch("/api/elements");
  elements = await res.json();
  renderTable();
}

function renderTable() {
  tableEl.innerHTML = "";
  // placeholders for the f-block gaps
  for (const [row, col, label] of [[6, 3, "57–71"], [7, 3, "89–103"]]) {
    const ph = document.createElement("div");
    ph.className = "cell placeholder";
    ph.style.gridRow = row;
    ph.style.gridColumn = col;
    ph.textContent = label;
    tableEl.appendChild(ph);
  }
  for (const el of elements) {
    const { row, col } = cellPosition(el);
    const btn = document.createElement("button");
    btn.className = "cell";
    btn.style.gridRow = row;
    btn.style.gridColumn = col;
    btn.title = `${el.name} (${el.number}), ${el.weight} g/mol`;
    btn.dataset.symbol = el.symbol;
    btn.innerHTML = `<span class="num">${el.number}</span><span>${el.symbol}</span>`;
    btn.addEventListener("click", () => {
      inputEl.value += el.symbol;
      inputEl.focus();
      update();
    });
    tableEl.appendChild(btn);
  }
}

function highlightSelected() {
  const inFormula = new Set(
    (inputEl.value.match(/[A-Z][a-z]?/g) || [])
  );
  for (const cell of tableEl.querySelectorAll(".cell[data-symbol]")) {
    cell.classList.toggle("selected", inFormula.has(cell.dataset.symbol));
  }
}

async function update() {
  const formula = inputEl.value.trim();
  highlightSelected();
  clearTimeout(debounceTimer);
  if (!formula) {
    totalEl.innerHTML = "—";
    breakdownEl.classList.add("hidden");
    errorEl.classList.add("hidden");
    return;
  }
  debounceTimer = setTimeout(async () => {
    try {
      const res = await fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formula }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      totalEl.innerHTML = `${data.total.toFixed(4)} <span class="unit">g/mol</span>`;
      errorEl.classList.add("hidden");
      const tbody = breakdownEl.querySelector("tbody");
      tbody.innerHTML = "";
      for (const b of data.breakdown) {
        const tr = document.createElement("tr");
        tr.innerHTML =
          `<td>${b.name} (${b.element})</td>` +
          `<td>×${b.count}</td>` +
          `<td>${b.weight.toFixed(3)}</td>` +
          `<td>${b.subtotal.toFixed(4)}</td>`;
        tbody.appendChild(tr);
      }
      const totalTr = document.createElement("tr");
      totalTr.innerHTML = `<td colspan="3">Total</td><td>${data.total.toFixed(4)}</td>`;
      tbody.appendChild(totalTr);
      breakdownEl.classList.remove("hidden");
    } catch (e) {
      totalEl.innerHTML = "—";
      breakdownEl.classList.add("hidden");
      errorEl.textContent = e.message;
      errorEl.classList.remove("hidden");
    }
  }, 150);
}

inputEl.addEventListener("input", update);
clearBtn.addEventListener("click", () => {
  inputEl.value = "";
  inputEl.focus();
  update();
});
document.querySelectorAll(".examples button").forEach((btn) => {
  btn.addEventListener("click", () => {
    inputEl.value = btn.dataset.formula;
    update();
  });
});

loadElements().then(update);
