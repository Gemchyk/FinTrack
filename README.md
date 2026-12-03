# FinTrack

A personal finance tracker. Record income and expenses, set a monthly spending goal for each category, and see where the money goes, month by month.

React and TypeScript on the client; Express and PostgreSQL on the server.

> **Try it without signing up:** press **Try demo** on the sign-in page to enter a shared demo account.

## Features

- **Accounts.** Sign up with email confirmation, reset a forgotten password by an email link. A session lasts a week; a password reset ends every session at once.
- **Transactions.** Income and expenses with a title, amount, date and optional category. Filter by type and category, edit, delete.
- **Categories and goals.** Six default categories plus your own, each with an optional monthly spending goal. The Expenses page shows what has been spent against every goal this month.
- **Overview.** The current balance, carried over from earlier months, with this month's income and expenses and the latest transactions.
- **Statistics.** For any month: the totals, spending per category against its goal, a pie chart by category and a bar chart of the last twelve months. Export the report to CSV or print it to PDF.
- **Monthly email report.** A summary of the past month, sent in the first days of the next one. It can be turned off in the profile.
- **Any currency.** Each account picks one of the ISO 4217 currencies; amounts are formatted for the interface language. The Balances page shows live exchange rates and BTC, ETH and TON prices.
- **Two languages and two themes.** English and Ukrainian, light and dark.
- **Phones.** A bottom tab bar instead of the sidebar, dialogs as bottom sheets, safe-area padding on iPhone. The app can be added to the home screen.

## Tech stack

| Part | Tools |
| --- | --- |
| Client | React 19, TypeScript, Vite, Redux Toolkit with RTK Query, React Router 7, Recharts, i18next, Sass |
| Server | Node.js 24 running TypeScript directly (no build step), Express 5, `pg`, JSON Web Tokens, bcrypt, express-rate-limit |
| Database | PostgreSQL |
| Email | Resend |
| Hosting | Vercel (client), Render (server), Neon (database), cron-job.org (daily job) |

## Project structure

```
client/                 React app (Vite)
  public/locales/       translations: en, uk
  src/pages/            thin route wrappers
  src/components/       UI; each feature's API endpoints live next to it
  src/store/api.ts      API base: auth header, sign-out on 401, cache invalidation
server/                 Express API
  index.ts              entry point; applies migrations on start
  auth.ts               sign-up, sign-in, demo, email links, profile
  spending.ts           transactions, categories, month figures
  jobs.ts               daily job: link cleanup and monthly reports
  mail.ts               emails (texts in emails/*.json, layouts in emails/*.html)
  migrations/           SQL files, applied in name order
shared/api-types.ts     JSON shapes shared by client and server
```

## Getting started

**Prerequisites:** Node.js 24 or newer, PostgreSQL 15 or newer.

1. Install the dependencies of both workspaces from the repository root:

   ```
   npm install
   ```

2. Create a database:

   ```sql
   CREATE ROLE fintrack LOGIN PASSWORD 'choose-a-password';
   CREATE DATABASE fintrack OWNER fintrack;
   ```

3. Configure the server. Copy the template and fill in `SECRET_KEY`, `DATABASE_URL` and `CRON_SECRET`:

   ```
   cp server/.env.example server/.env
   ```

   Generate each secret with:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Keep `MAIL_TO_CONSOLE=1`: emails are printed to the server console, so no mail account is needed.

4. Start the server and the client in two terminals:

   ```
   npm run dev:server    # http://localhost:5050, creates the tables on first start
   npm run dev:client    # http://localhost:5173
   ```

5. Sign up, open the confirmation link printed in the server console, then sign in.

## Configuration

Server variables go in `server/.env` locally and in the hosting dashboard in production.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | yes | Signs the session tokens |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `CLIENT_URL` | yes | The client's origin without a trailing slash; used for CORS and the links in emails |
| `TRUST_PROXY_HOPS` | yes | Proxies in front of the server: `0` locally, `3` on Render. The rate limits depend on it |
| `CRON_SECRET` | yes | Expected in the `X-Cron-Secret` header of `POST /jobs/daily` |
| `MAIL_TO_CONSOLE` | local only | `1` prints emails to the console instead of sending them |
| `RESEND_API_KEY`, `MAIL_FROM` | unless `MAIL_TO_CONSOLE=1` | Resend API key and a sender on a domain verified in Resend |
| `PORT` | no | Defaults to `5050` |
| `DEMO_EMAIL` | no | The account that **Try demo** enters without a password. Anyone can use it, so never point it at a real account |

The client reads one variable, `VITE_API_URL`: the server's address, `http://localhost:5050` by default.

## Scripts

Run from the repository root.

| Command | What it does |
| --- | --- |
| `npm run dev:server` | Starts the API and restarts it on changes |
| `npm run dev:client` | Starts the Vite dev server |
| `npm run start:server` | Starts the API without watching (production) |
| `npm run build` | Type-checks and builds the client |
| `npm run typecheck` | Runs `tsc` over the client and the server |
| `npm run lint` | Runs ESLint over the client |
| `npm test --workspace server` | Server unit tests (`node:test`) |
| `npm test --workspace client` | Client unit tests (`node:test`) |

## Deployment

- **Database: Neon.** Create a project and use its connection string as `DATABASE_URL`. The server creates and updates the tables itself on start.
- **Server: Render.** A Node web service with the build command `npm install` and the start command `npm run start:server`. Set the variables from [Configuration](#configuration), with `TRUST_PROXY_HOPS=3` and `CLIENT_URL` set to the Vercel address.
- **Client: Vercel.** Set the root directory to `client`; its `vercel.json` sends every path to `index.html`. Set `VITE_API_URL` to the Render address.
- **Daily job: cron-job.org.** Once a day, for example at 06:00 UTC, send `POST https://<server>/jobs/daily` with the header `X-Cron-Secret: <CRON_SECRET>`. The job deletes spent email links and, on days 1 to 7 of a month, emails the reports for the past month.

On free plans the services sleep when idle. A Render free service sleeps after 15 minutes, and the first request after that takes about a minute. While a tab with the app is open, the client pings the server to keep it awake. A cron call to `GET /` every 10 to 14 minutes does the same without an open tab. Neon's free compute also sleeps after 5 minutes, but it wakes quickly; keeping it awake with queries would use up the free monthly compute allowance.

## Design notes

- **Data isolation.** Every query is scoped by `user_id`. A transaction's category is referenced by the pair `(user_id, category_id)`, so the database itself refuses a category that belongs to another user.
- **Sessions.** A token carries the account's token version, and every request checks it. A password reset increments the version, which ends all existing sessions immediately.
- **Email links.** Only a SHA-256 hash of each link token is stored. A link works once and for one hour.
- **Rate limits.** The sign-in, sign-up and password endpoints are rate limited. Endpoints that send email have a lower, separate limit.
- **Money.** Amounts are stored as `numeric` and summed in SQL, so no floating-point drift reaches the screen. The amount input's step follows the currency's minor units.
- **Months.** The client sends its local month to the server. A server clock in UTC would otherwise put the first hours of a month in Kyiv into the previous month.
- **Monthly reports.** Each send is recorded before the email goes out and carries an idempotency key, so a repeated or retried daily run never sends a report twice.
