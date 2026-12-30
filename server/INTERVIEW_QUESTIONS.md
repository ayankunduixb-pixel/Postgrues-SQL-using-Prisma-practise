# Top 20 Backend Interview Questions & Answers (Node.js, Express, PostgreSQL & Prisma)

Tailored specifically to the concepts, code patterns, and database schema you built in this repository.

---

### 1. Why use an ORM like Prisma with PostgreSQL instead of writing raw SQL everywhere?
**Answer:**
Prisma gives type-safe queries, auto-generated client methods from `schema.prisma`, built-in SQL injection protection via parameterized queries, declarative schema migrations (`prisma migrate`), and clean handling of relations (`include`, `select`, `connect`). For complex analytics or ultra-hot paths where ORM overhead matters, Prisma also lets you drop down to `$queryRaw` safely.

---

### 2. Explain `1:1`, `1:N`, and `M:N` relationships using examples from this project.
**Answer:**
- **One-to-One (`1:1`):** `User` ↔ `Profile`. `Profile` has `userId String @unique` referencing `User.id`. The `@unique` constraint guarantees one user has at most one profile.
- **One-to-Many (`1:N`):** `User` → `Order`. `Order` has `userId String` (not unique) referencing `User.id`, while `User` has `order Order[]`. One user can have many orders.
- **Many-to-Many (`M:N`):** `product` ↔ `Category`. Both models have list fields (`categories Category[]` and `products product[]`), and Prisma manages the underlying PostgreSQL join table automatically.

---

### 3. How does Prisma handle Many-to-Many (`M:N`) relationships implicitly vs explicitly?
**Answer:**
- **Implicit (used in `product` ↔ `Category`):** You just declare array relation fields on both models. Prisma creates and manages a hidden join table (`_CategoryToproduct`). Use this when you only need the link.
- **Explicit:** You create a dedicated join model (e.g., `OrderItem` connecting `Order` and `product`). Use this when the relationship itself needs extra columns like `quantity`, `unitPrice`, or `assignedAt`.

---

### 4. What is the difference between `select` and `include` in Prisma?
**Answer:**
- **`select`** chooses *only* the exact fields you want returned (e.g., `getUsersWithOrders` selects only `name`, `email`, and `order: { select: { id, total } }`). This minimizes payload size and prevents leaking sensitive fields like passwords.
- **`include`** returns **all** scalar fields of the main model *plus* the specified relation (e.g., `getUsersWithProfile` uses `include: { profile: true }`).
- You cannot use `select` and `include` at the same level on the same query.

---

### 5. What is the difference between `findUnique`, `findFirst`, and `findMany`?
**Answer:**
- **`findUnique`:** Queries by an `@id` or `@unique` field only and returns a single object or `null`. Fastest and guarantees at most one row.
- **`findFirst`:** Can filter by *any* field (even non-unique ones) and returns the first matching record or `null`.
- **`findMany`:** Returns an array of all matching records (empty array `[]` if none match).

---

### 6. Why did we add `@@index([name])` on the `product` model, and what are the trade-offs of indexes?
**Answer:**
An index creates a fast lookup data structure (like a B-tree in PostgreSQL) on `name` so queries filtering or sorting by `name` don't scan the entire table (Sequential Scan → Index Scan).
- **Trade-off:** Indexes speed up `READ` (`SELECT`) queries, but slightly slow down `WRITE` (`INSERT`, `UPDATE`, `DELETE`) operations and consume extra disk space because PostgreSQL must update the index on every write.

---

### 7. Compare `autoincrement()`, `cuid()`, and `uuid()` for primary keys.
**Answer:**
- **`autoincrement()` (Int):** Compact (4 bytes), fast joins, human-readable (`1, 2, 3`). Downside: predictable (exposes record count and allows ID enumeration in URLs).
- **`cuid()` (String):** URL-safe, collision-resistant, roughly sortable by time, safe to generate client-side or in distributed systems (`User`).
- **`uuid()` (String):** 128-bit standard universally unique ID (`Order`), impossible to guess, great for distributed systems, though slightly larger index size than `Int`.

---

### 8. What is the difference between `prisma migrate dev`, `prisma db push`, and `prisma generate`?
**Answer:**
- **`prisma migrate dev --name <name>`:** Compares `schema.prisma` with the database, generates a versioned `.sql` file in `prisma/migrations/`, applies it, and updates the client. Best for team/production workflows with migration history.
- **`prisma db push`:** Pushes schema changes directly to the DB *without* creating SQL migration files. Useful only for rapid prototyping.
- **`prisma generate`:** Reads `schema.prisma` and regenerates the `@prisma/client` code inside `node_modules` so your JS/TS code reflects new models and fields. It does **not** touch the database.

---

### 9. What is the N+1 query problem, and how does Prisma avoid it?
**Answer:**
The N+1 problem occurs when you run `1` query to fetch `N` parent records (e.g., 100 users) and then loop in JavaScript running `N` separate queries to fetch each user's orders (`101` total DB round-trips).
Prisma's `include` and `select` on relations batch the nested lookups (or use SQL joins) into a small constant number of queries instead of `N+1`.

---

### 10. How does pagination work (`skip` / `take` vs Cursor-based pagination)?
**Answer:**
- **Offset Pagination (used in `filterProduct`):** `skip: (page - 1) * limit, take: limit`. Simple and allows jumping to any page (`page=5`). Downside: slows down on huge tables because PostgreSQL still scans and discards skipped rows, and items can shift if rows are inserted/deleted.
- **Cursor-based Pagination:** Uses `cursor: { id: lastSeenId }, take: limit, skip: 1`. Constant-time performance even at millions of rows; ideal for infinite scroll.

---

### 11. In `updateProduct`, why do we write `price === undefined ? undefined : Number(price)`?
**Answer:**
In Prisma, passing `undefined` for a field in `data` tells Prisma to **leave that column untouched** (partial update), whereas passing `null` attempts to set the column to SQL `NULL` (which fails on a required field) and `Number(undefined)` produces `NaN`! Checking `=== undefined` ensures partial updates don't corrupt existing data, and also correctly allows `0` as a valid price.

---

### 12. Explain the difference between `PUT` and `PATCH`.
**Answer:**
- **`PUT`:** Intended to replace the entire resource (idempotent).
- **`PATCH`:** Intended for partial updates (sending only the fields you want to change).
*(In practice, Express routes often use `PUT` for updates, as in `/product/update/:id`, while handling partial fields safely in the controller.)*

---

### 13. What HTTP status codes should a REST API return and why?
**Answer:**
- `200 OK` — Successful `GET`, `PUT`, `PATCH`, or `DELETE`.
- `201 Created` — Successful `POST` that created a new resource.
- `400 Bad Request` — Missing/invalid client input (e.g., missing `name` or `price`).
- `401 Unauthorized` — Authentication missing or invalid.
- `403 Forbidden` — Authenticated, but lacks permission.
- `404 Not Found` — Resource ID does not exist (e.g., Prisma error `P2025`).
- `409 Conflict` — Duplicate unique field (e.g., Prisma error `P2002` for duplicate email).
- `500 Internal Server Error` — Unexpected server/database failure.

---

### 14. What is Express middleware, and what does `app.use(express.json())` do?
**Answer:**
Middleware is a function with access to `(req, res, next)` that executes during the request-response cycle. It can inspect/modify `req` or `res`, end the request, or pass control via `next()`.
`express.json()` is built-in middleware that reads incoming request streams with `Content-Type: application/json`, parses the JSON text, and attaches the resulting JavaScript object to `req.body`. Without it, `req.body` is `undefined`.

---

### 15. How is error handling in Express 5 different from Express 4 for `async` routes?
**Answer:**
In Express 4, an unhandled rejected promise inside an `async` controller wouldn't reach Express's error middleware unless wrapped in `try/catch` or `next(err)`. **Express 5** automatically catches rejected promises from `async` route handlers and forwards them to error-handling middleware `(err, req, res, next)`. Using `try/catch` in controllers (like in this repo) is still great for returning custom status codes (`P2025`, `P2002`, etc.).

---

### 16. Why do we use `@prisma/adapter-pg` and `pg` (and a pooled URL on Neon) in Prisma 7?
**Answer:**
Opening a brand-new TCP + TLS + PostgreSQL handshake for every HTTP request is slow and quickly exhausts database connection limits. Connection pooling reuses a pool of open connections across requests. In Prisma 7, driver adapters like `PrismaPg` (`@prisma/adapter-pg`) wrap the `pg` Pool directly inside Node.js, giving better serverless/edge compatibility and connection management.

---

### 17. Why use Prisma `aggregate` and `groupBy` instead of fetching all rows and calculating in JavaScript?
**Answer:**
Fetching 100,000 products into Node.js just to compute `_avg`, `_sum`, `_min`, `_max`, or counts wastes network bandwidth and server RAM. `aggregate()` and `groupBy()` translate directly to SQL (`COUNT`, `AVG`, `SUM`, `GROUP BY`), so PostgreSQL computes the result natively and sends back only a few bytes of JSON.

---

### 18. What is the difference between `connect`, `create`, and `connectOrCreate` in Prisma nested writes?
**Answer:**
- **`connect`:** Links to an **already existing** record by its unique ID/field (used in `createOrder`, `createProfile`, `updateProductCategories`). Fails if the target doesn't exist.
- **`create`:** Creates a brand-new related record at the same time in a single transaction.
- **`connectOrCreate`:** Connects to an existing record if found, otherwise creates it.

---

### 19. Compare CommonJS vs ES Modules in Node.js.
**Answer:**
- **CommonJS (CJS):** `require()` / `module.exports`, synchronous loading, default in older Node projects.
- **ES Modules (ESM):** `import` / `export` (enabled via `"type": "module"` in `package.json`), standard JavaScript module system, supports static analysis/tree-shaking and top-level `await`, and requires explicit `.js` extensions on relative file imports.

---

### 20. How do you secure a Node + Express + Prisma backend for production?
**Answer:**
1. **Secrets:** Never commit `.env` (keep `.env*` in `.gitignore`).
2. **Input validation:** Validate types/schemas (e.g., with `zod`) before passing `req.body` to Prisma, and handle `Number.isNaN(id)` on params.
3. **Prisma error handling:** Map `P2002` (unique violation) → `409` and `P2025` (not found) → `404` without leaking raw database stack traces to the client.
4. **Rate limiting & headers:** Add `helmet`, `cors` (restricted origins), and `express-rate-limit`.
5. **Avoid over-fetching:** Use `select` to never expose sensitive fields (like `passwordHash`).
