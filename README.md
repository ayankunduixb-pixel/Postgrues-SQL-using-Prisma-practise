# PERN Stack Backend Practice (Express 5 + PostgreSQL + Prisma 7)

A hands-on backend practice repository built with **Node.js (ES Modules)**, **Express 5**, **PostgreSQL (Neon)**, and **Prisma ORM v7** (`@prisma/adapter-pg`).

This project covers REST API architecture, relational database modeling (`1:1`, `1:N`, `M:N`), Prisma migrations, filtering, searching, pagination, aggregations, grouping, and nested relation queries.

---

## Tech Stack

| Layer | Technology | Version (from `package.json`) |
| :--- | :--- | :--- |
| Runtime | Node.js (ESM `"type": "module"`) | — |
| Web Framework | Express | `^5.3.0` |
| ORM | Prisma + `@prisma/client` | `^7.10.1` |
| Database Driver / Adapter | `pg` + `@prisma/adapter-pg` | `^8.23.1` / `^7.10.1` |
| Database | PostgreSQL (Neon Serverless) | — |
| Environment Config | `dotenv` | `^18.0.10` |
| Dev Server | `nodemon` | `^3.1.14` |

---

## Project Structure

```text
PERN-stack-practise/
├── README.md                    # Project overview & setup guide (you are here)
├── LEARNING.md                  # Structured course notes & debugging lessons
├── REST_APIS.md                 # Complete REST API documentation & payloads
├── INTERVIEW_QUESTIONS.md       # Top 20 interview Q&As tailored to this stack
└── server/
    ├── index.js                 # Express app entry point, middleware & route mounting
    ├── package.json             # Dependencies & scripts ("dev": "nodemon index.js")
    ├── prisma7.config.ts        # Prisma v7 CLI configuration (schema, migrations, DB URL)
    ├── .env                     # Environment variables (PORT, DATABASE_URL) - gitignored
    ├── .gitignore               # Ignores node_modules, .env*, generated/prisma, editor dirs
    ├── configs/
    │   └── db.js                # PrismaClient initialization with PrismaPg adapter & connectDb()
    ├── controllers/
    │   ├── product.controller.js # Product & Category CRUD, filter, search, stats, groupBy
    │   ├── user.controller.js    # User & Profile creation + relational queries
    │   └── order.controller.js   # Order creation linked to User
    ├── routes/
    │   ├── product.route.js     # /product/* routes
    │   ├── user.route.js        # /user/* routes
    │   └── order.route.js       # /order/* routes
    └── prisma/
        ├── schema.prisma        # Database models & relations
        └── migrations/          # Versioned SQL migration history
```

---

## Database Schema & Relationships

Defined in `server/prisma/schema.prisma`:

- **`product`** (`id` Int autoincrement, `name` String with `@@index([name])`, `price` Float, `createdAt` DateTime)
- **`Category`** (`id` Int autoincrement, `name` String)
  - **Many-to-Many (`M:N`)** with `product` via Prisma's implicit join table (`categories Category[]` ↔ `products product[]`).
- **`User`** (`id` String `cuid()`, `name` String, `email` String `@unique`, `age` Int?)
  - **One-to-One (`1:1`)** with **`Profile`** (`userId String @unique` foreign key).
  - **One-to-Many (`1:N`)** with **`Order`** (`id` String `uuid()`, `total` Float, `userId` String foreign key).

---

## Quick Start

1. **Install dependencies**
   ```bash
   cd server
   npm install
   ```

2. **Configure environment variables (`server/.env`)**
   ```env
   PORT=8000
   DATABASE_URL="postgresql://<user>:<password>@<host>/<db>?sslmode=require"
   ```

3. **Run Prisma migrations & generate client**
   ```bash
   npx prisma validate
   npx prisma migrate dev --name <migration_name>
   npx prisma generate
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Server runs at `http://localhost:8000/`.

---

## Companion Docs in This Repo

- **[LEARNING.md](./server/LEARNING.md)** — Everything learned in this course (ESM, Express MVC, Prisma 7, relations, queries, and real bugs solved).
- **[REST_APIS.md](./server/REST_APIS.md)** — Endpoint-by-endpoint guide with HTTP methods, sample requests, responses, and edge-case notes.
- **[INTERVIEW_QUESTIONS.md](./server/INTERVIEW_QUESTIONS.md)** — Top 20 backend/PostgreSQL/Prisma/Express interview questions & answers for job prep.
