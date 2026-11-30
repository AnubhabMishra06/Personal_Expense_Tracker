const records = [];

function addRecord(description, amount, type, category) {
  if (!description.trim() || !category.trim() || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid record");
  }

  const record = {
    description: description.trim(),
    amount,
    type,
    category
  };

  records.push(record);
  return record;
}

function balance() {
  return records.reduce(
    (sum, record) => sum + (record.type === "income" ? record.amount : -record.amount),
    0
  );
}

function render() {
  const list = document.getElementById("records");
  if (!list) return;

  list.innerHTML = records
    .map(record => {
      const item = document.createElement("li");
      item.textContent = `${record.description} — ${record.type} — ${record.category}: ${record.amount.toFixed(2)}`;
      return item.outerHTML;
    })
    .join("");

  document.getElementById("balance").textContent = balance().toFixed(2);
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("expenseForm");

    form.addEventListener("submit", event => {
      event.preventDefault();

      try {
        addRecord(
          document.getElementById("description").value,
          Number(document.getElementById("amount").value),
          document.getElementById("type").value,
          document.getElementById("category").value
        );
        render();
        form.reset();
      } catch (error) {
        alert(error.message);
      }
    });

    document.getElementById("clear").addEventListener("click", () => {
      records.length = 0;
      render();
    });
  });
}

if (typeof module !== "undefined") {
  module.exports = { records, addRecord, balance, render };
}
