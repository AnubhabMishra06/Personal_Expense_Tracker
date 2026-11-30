const express = require("express");
const { Pool } = require("pg");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Connect a PostgreSQL database before starting the app.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes("railway.internal") ? false : { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname)));

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Health check failed:", error.message);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.get("/api/transactions", async (_req, res) => {
  try {
    const [records, totals] = await Promise.all([
      pool.query("SELECT id, description, amount::float8 AS amount, type, category, to_char(transaction_date, 'YYYY-MM-DD') AS date FROM transactions ORDER BY transaction_date DESC, id DESC LIMIT 100"),
      pool.query("SELECT COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::float8 AS income, COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::float8 AS expenses FROM transactions")
    ]);
    const income = totals.rows[0].income;
    const expenses = totals.rows[0].expenses;
    res.json({ transactions: records.rows, summary: { income, expenses, balance: income - expenses } });
  } catch (error) {
    console.error("Could not list transactions:", error.message);
    res.status(500).json({ error: "Unable to load transactions from the database." });
  }
});

app.post("/api/transactions", async (req, res) => {
  const { description, amount, type, category, date } = req.body || {};
  const cleanDescription = typeof description === "string" ? description.trim() : "";
  const cleanCategory = typeof category === "string" ? category.trim() : "";
  const parsedAmount = Number(amount);
  const validDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date + "T00:00:00Z"));
  if (!cleanDescription || cleanDescription.length > 90 || !cleanCategory || cleanCategory.length > 40 ||
      !Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1000000000 ||
      !["income", "expense"].includes(type) || !validDate) {
    return res.status(400).json({ error: "Please enter a valid description, amount, type, category and date." });
  }
  try {
    const result = await pool.query(
      "INSERT INTO transactions (description, amount, type, category, transaction_date) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [cleanDescription, parsedAmount, type, cleanCategory, date]
    );
    res.status(201).json({ id: result.rows[0].id, message: "Transaction saved." });
  } catch (error) {
    console.error("Could not create transaction:", error.message);
    res.status(500).json({ error: "Unable to save this transaction." });
  }
});

app.delete("/api/transactions/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid transaction ID." });
  try {
    const result = await pool.query("DELETE FROM transactions WHERE id = $1", [id]);
    if (!result.rowCount) return res.status(404).json({ error: "Transaction not found." });
    res.json({ message: "Transaction deleted." });
  } catch (error) {
    console.error("Could not delete transaction:", error.message);
    res.status(500).json({ error: "Unable to delete this transaction." });
  }
});

app.delete("/api/transactions", async (_req, res) => {
  try {
    await pool.query("DELETE FROM transactions");
    res.json({ message: "All transactions cleared." });
  } catch (error) {
    console.error("Could not clear transactions:", error.message);
    res.status(500).json({ error: "Unable to clear transactions." });
  }
});

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id BIGSERIAL PRIMARY KEY,
      description VARCHAR(90) NOT NULL,
      amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
      type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
      category VARCHAR(40) NOT NULL,
      transaction_date DATE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query("CREATE INDEX IF NOT EXISTS transactions_date_id_idx ON transactions (transaction_date DESC, id DESC)");
  app.listen(port, "0.0.0.0", () => console.log(`Personal Expense Tracker listening on port ${port}`));
}

start().catch(error => {
  console.error("Application startup failed:", error);
  process.exit(1);
});

process.on("SIGTERM", async () => {
  await pool.end();
  process.exit(0);
});
