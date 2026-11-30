# Spendwise – Personal Expense Tracker

A simple, responsive college mini-project for recording income and expenses in Indian Rupees (₹).

## Live Website

**Deployed application:** https://personal-expense-tracker-production-65cf28fd.up.railway.app

Open the live Spendwise application: [Personal Expense Tracker](https://personal-expense-tracker-production-65cf28fd.up.railway.app)

## Features
- Add income and expense transactions
- Description, category and date for each record
- Automatic income, expense and available-balance totals
- Recent transaction history
- Delete one transaction or clear all records
- Responsive dashboard for desktop and mobile
- PostgreSQL persistence, so records remain after refresh and across browser sessions

## Technology
HTML, CSS, JavaScript, Node.js, Express and PostgreSQL.

## Run locally
1. Install Node.js 18 or newer and PostgreSQL.
2. Clone this repository and run `npm install`.
3. Create a PostgreSQL database.
4. Set `DATABASE_URL` to your PostgreSQL connection string.
5. Run `npm start` and open `http://localhost:3000`.

Example:
```bash
DATABASE_URL=postgresql://username:password@localhost:5432/expense_tracker npm start
```

The application creates the `transactions` table and its date index automatically when the server starts. No manual SQL setup is required.

## Railway deployment
Deploy this repository as a Node.js service and add a PostgreSQL service to the same Railway project. Set the app service variable:

```
DATABASE_URL=${{Postgres.DATABASE_URL}}
```

Railway supplies the database connection string. Keep credentials in environment variables and never commit them to GitHub.

## API
- `GET /api/health` – database connection health
- `GET /api/transactions` – transactions and summary totals
- `POST /api/transactions` – add a transaction
- `DELETE /api/transactions/:id` – delete one transaction
- `DELETE /api/transactions` – clear all transactions
