# 🚀 Aegis: Next-Gen Network Operations Center

[![NestJS](https://img.shields.io/badge/backend-NestJS%2011-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![Fastify](https://img.shields.io/badge/adapter-Fastify%205-black?logo=fastify&logoColor=white)](https://www.fastify.io/)
[![Drizzle](https://img.shields.io/badge/orm-Drizzle-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![PostgreSQL](https://img.shields.io/badge/db-PostgreSQL%20%26%20Timescale-336791?logo=postgresql&logoColor=white)](https://www.timescale.com/)
[![License](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

**Aegis** is a high-performance **Network Operations Center (NOC)** platform designed for real-time observability, infrastructure monitoring, and alerting. It provides a "single pane of glass" to manage the health of distributed services with an architecture optimized for massive time-series data.

---

## 🏗️ System Architecture

Aegis is built on principles of high availability and low latency, tailored for mission-critical infrastructure:

* **API Core:** Powered by **NestJS 11** with the **Fastify 5** adapter, ensuring the highest throughput in the Node.js ecosystem.
* **Aegis Collector Agent:** A lightweight agent (planned in Go/Rust) designed to be deployed on remote nodes to collect system metrics (CPU, RAM, Disk, I/O) and push them to the central API.
* **Dual-Database Strategy:**
    * **PostgreSQL:** Persistence for relational data (identity, RBAC, monitor configurations).
    * **TimescaleDB:** A Postgres extension optimized for massive metrics and uptime logs via *Hypertables*.
* **Real-time Layer:** **DragonflyDB** (multi-threaded Redis replacement) serves as an ultra-performance cache for live service states and rate limiting.
* **Astro Dashboard:** A modern, blazing-fast web interface built with **Astro**, utilizing its "Islands Architecture" for interactive monitoring components (planned).

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend Framework** | NestJS 11 + Fastify 5 |
| **Data Access** | Drizzle ORM (Modular Schema Design) |
| **Relational DB** | PostgreSQL 16 |
| **Time-Series DB** | TimescaleDB (Metrics & Uptime history) |
| **In-Memory / Cache** | DragonflyDB (Redis-compatible) |
| **Frontend** | Astro + TailwindCSS (Planned) |
| **Remote Agent** | Go Collector (Planned) |
| **Tooling** | Biome, pnpm, Docker Compose |

---

## ✨ Key Features

-   **Distributed Monitoring** — Centralized visualization of metrics collected by remote Aegis Agents.
-   **Uptime Monitoring** — Intelligent availability checks (HTTP, TCP, ICMP) with detailed incident history.
-   **TimescaleDB Hypertables** — Optimized storage for millions of heartbeats with native data compression.
-   **Advanced RBAC** — Role-based access control (`Admin`, `Operator`, `Viewer`) with `@Roles()` and guards.
-   **Setup-only first user** — No open registration; first admin via `/setup`; invited users get email credentials and must change password on first login.
-   **Dual DB provider** — Dependency injection with **Symbols** (`DB_MAIN`, `DB_UPTIME`) for PostgreSQL and TimescaleDB.

---

## 📂 Project Structure

```text
Aegis/
├── backend/                          # NestJS + Fastify API
│   ├── src/
│   │   ├── common/                   # Shared utilities and cross-cutting concerns
│   │   │   ├── decorators/           # e.g. GetUser, request-scoped helpers
│   │   │   ├── dtos/                 # Shared DTOs (pagination, etc.)
│   │   │   ├── enums/                # e.g. UserRole (Admin, Operator, Viewer)
│   │   │   ├── filters/              # HTTP exception filter, etc.
│   │   │   └── helpers/              # DB error handling, formatters
│   │   ├── core/
│   │   │   └── database/             # Drizzle setup and schemas
│   │   │       ├── database.constants.ts   # DI symbols (DB_MAIN, DB_UPTIME)
│   │   │       ├── database.module.ts      # Pool + Drizzle providers
│   │   │       └── schemas/
│   │   │           ├── main/         # PostgreSQL – users, auth, app data
│   │   │           │   ├── index.ts
│   │   │           │   ├── users.ts
│   │   │           │   ├── emails-verified.ts
│   │   │           │   └── password-reset-code.ts
│   │   │           └── uptime/      # TimescaleDB – metrics & uptime (hypertables)
│   │   │               └── index.ts
│   │   ├── modules/
│   │   │   ├── auth/                 # Setup, login, invite, JWT, RBAC
│   │   │   │   ├── adapters/         # e.g. bcrypt hashing
│   │   │   │   ├── decorators/       # @Auth(), @Roles()
│   │   │   │   ├── dtos/             # setup, login, invite, change-password, reset-password
│   │   │   │   ├── guards/           # JWT guard, roles guard
│   │   │   │   ├── interfaces/       # JWT payload, etc.
│   │   │   │   └── strategies/       # passport JWT (and local if used)
│   │   │   └── emails/               # Transactional email (nodemailer: verification, reset, invite)
│   │   ├── app.module.ts
│   │   └── main.ts                   # Fastify bootstrap, validation, cookies
│   ├── drizzle.main.config.ts        # Migrations for main PostgreSQL
│   ├── drizzle.uptime.config.ts      # Migrations for TimescaleDB
│   ├── docker-compose.yml            # TimescaleDB + DragonflyDB
│   ├── .env.template                 # Required env vars (copy to .env)
│   ├── biome.json                    # Lint & format config
│   └── package.json
├── frontend/                         # Astro dashboard (planned)
├── agent/                            # Remote metric collector (planned)
├── AUTHORS
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20+
- **pnpm** 9+
- **Docker** and **Docker Compose** (for TimescaleDB and DragonflyDB)

### 1. Clone and install

```bash
git clone https://github.com/your-org/Aegis.git
cd Aegis/backend
pnpm install
```

### 2. Environment

Copy the template and edit with your values:

```bash
cp .env.template .env
```

| Variable | Description |
|----------|-------------|
| `POSTGRES_URL` | Main PostgreSQL connection string |
| `TIMESCALEDB_URL` | TimescaleDB connection (can match `POSTGRES_URL` if using one instance) |
| `REDIS_URL` | DragonflyDB/Redis URL (e.g. `redis://localhost:6379`) |
| `JWT_SECRET` | Secret for signing JWTs |
| `COOKIE_SECRET` | Secret for signed cookies |
| `ACCESS_TOKEN`, `REFRESH_TOKEN` | JWT secrets; `*_EXPIRES` for TTL (ms) |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | SMTP settings for verification, reset, and invite emails |

### 3. Start databases

From the `backend/` directory:

```bash
docker compose up -d
```

This starts **TimescaleDB** (port `5432`) and **DragonflyDB** (port `6379`). Ensure the credentials in `.env` match `docker-compose.yml` (default: user `aegis`, password `aegis12345`, db `aegisdb`).

### 4. Run migrations

Apply both schema sets (order does not matter if they use separate DBs or the same DB with different schemas):

```bash
pnpm db:push:main    # Main app tables (users, auth, etc.)
pnpm db:push:uptime  # Uptime/metrics schema (TimescaleDB)
```

For production, prefer generating and running migrations:

```bash
pnpm db:generate:main && pnpm db:migrate:main
pnpm db:generate:uptime && pnpm db:migrate:uptime
```

### 5. Start the API

```bash
pnpm start:dev
```

The API runs at **http://localhost:3000** (or the `PORT` in `.env`). You can hit health/auth endpoints and use Swagger if configured.

### Optional: Drizzle Studio

Inspect or edit data with Drizzle Studio (uses your env; you may need to point it at the desired DB):

```bash
pnpm db:studio
```

---

## 🤝 Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for workflow, code style, and backend scripts.

---

## 📄 License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for full terms.

## 👤 Authors

See [AUTHORS](AUTHORS).