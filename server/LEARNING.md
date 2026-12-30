# Backend Course Learnings & Revision Notes

This document summarizes all concepts practiced, patterns implemented, and real errors debugged while building the `server/` backend.

---

## 1. Node.js & ES Modules (`"type": "module"`)

- Setting `"type": "module"` in `server/package.json` enables modern `import` / `export` syntax instead of CommonJS `require()`.
- **Mandatory file extensions:** In Node.js ESM, relative imports **must** include `.js`:
  ```js
  // Wrong (throws ERR_MODULE_NOT_FOUND)
  import { connectDb } from "./configs/db";

  // Right
  import { connectDb } from "./configs/db.js";
  ```
- **Default vs Named Exports:**
  - Routers use `export default productRouter` → imported as `import productRouter from "./routes/product.route.js"`.
  - Controllers and DB helpers use named exports (`export const createProduct = ...`, `export { prisma }`) → imported with `{ createProduct }`.

---

## 2. Express 5 Architecture (Routes + Controllers)

The project follows a clean separation of concerns:

1. **`index.js` (App Entry Point):**
   - Loads `.env` with `dotenv.config()`.
   - Registers JSON body parsing middleware: `app.use(express.json())`.
   - Mounts feature routers:
     - `app.use("/product", productRouter)`
     - `app.use("/user", userRouter)`
     - `app.use("/order", orderRouter)`
   - Starts HTTP server with `app.listen(PORT, ...)` and calls `connectDb()`.
2. **`routes/*.route.js`:** Maps HTTP methods + URL paths to controller functions using `express.Router()`.
3. **`controllers/*.controller.js`:** Handles request validation, Prisma queries, and HTTP responses.

### Reading Request Data in Express
- **`req.body`** — JSON payload sent in `POST`/`PUT` requests (requires `app.use(express.json())`).
- **`req.params`** — Dynamic URL segments, e.g. `/product/get/:id` → `Number(req.params.id)`.
- **`req.query`** — URL query parameters, e.g. `/product/filter?price=30&page=1&limit=2` → `req.query.price`.

---

## 3. Prisma ORM v7 + PostgreSQL (`@prisma/adapter-pg`)

Prisma v7 separates CLI configuration from `schema.prisma` and uses driver adapters at runtime:

- **`server/prisma7.config.ts`:**
  - Loads `.env` (`import "dotenv/config"`).
  - Configures schema path (`prisma/schema.prisma`), migrations directory (`prisma/migrations`), and `datasource.url: process.env.DATABASE_URL`.
  - Requires `@types/node` (and `/// <reference types="node" />` if no `tsconfig.json` exists) so TypeScript recognizes `process`.
- **`server/configs/db.js`:**
  - Creates a `PrismaPg` adapter with `connectionString` and passes it into `new PrismaClient({ adapter })`.
  - Exports `prisma` singleton and `connectDb()`.

---

## 4. Prisma Schema Modeling & Relationships

### ID Strategies & Field Attributes
| Strategy | Example in `schema.prisma` | When to Use |
| :--- | :--- | :--- |
| Auto-increment integer | `id Int @id @default(autoincrement())` | Simple sequential IDs (`product`, `Profile`, `Category`) |
| CUID | `id String @id @default(cuid())` | Collision-resistant, URL-safe string IDs (`User`) |
| UUID | `id String @id @default(uuid())` | Globally unique random IDs (`Order`) |
| Timestamp | `createdAt DateTime @default(now())` | Audit/creation tracking (`product`) |
| Unique constraint | `email String @unique` | Prevent duplicates (`User.email`) |
| Optional field | `age Int?`, `bio String?` | Nullable columns |
| Database index | `@@index([name])` | Speeds up `WHERE` / search queries on `product.name` |

### Three Core Relational Patterns Practiced

1. **One-to-One (`1:1`) — `User` ↔ `Profile`**
   - `Profile` holds `userId String @unique` and `@relation(fields: [userId], references: [id])`.
   - `@unique` on the foreign key enforces that one user can have at most one profile.

2. **One-to-Many (`1:N`) — `User` → `Order[]`**
   - `Order` holds `userId String` (not unique) and `@relation(fields: [userId], references: [id])`.
   - `User` has `order Order[]`. One user can place many orders.

3. **Many-to-Many (`M:N`) — `product` ↔ `Category`**
   - Both models declare list fields (`categories Category[]` on `product`, `products product[]` on `Category`).
   - Prisma automatically manages the hidden join table in PostgreSQL.

---

## 5. Prisma CLI Workflow

```bash
# 1. Validate schema syntax and relations
npx prisma validate

# 2. Create a new SQL migration and apply it to PostgreSQL
#    (Always use double dashes: --name, NOT -name)
npx prisma migrate dev --name add_models

# 3. Regenerate @prisma/client types/methods after schema changes
npx prisma generate
```

---

## 6. Query Techniques Practiced

- **Basic CRUD:** `create()`, `findMany()`, `findUnique()`, `update()`, `delete()`.
- **Connecting Relations (`connect`):**
  - Linking `Order` or `Profile` to an existing `User`:
    `user: { connect: { id: userId } }`
  - Linking multiple categories to a product:
    `categories: { connect: categoryIds.map((id) => ({ id: Number(id) })) }`
- **`select` vs `include`:**
  - `select` fetches only specific columns (`getUsersWithOrders` returns `name`, `email`, and each order's `id` & `total`).
  - `include` returns all scalar columns of the parent plus the related object (`getUsersWithProfile` includes `profile: true`).
- **Filtering, Sorting & Offset Pagination (`filterProduct`):**
  - `where: { price: { gte: minPrice } }`
  - `orderBy: { price: "asc" }`
  - `skip: (page - 1) * limit`, `take: limit`
- **Case-Insensitive Search (`searchProduct`):**
  - `where: { name: { contains: name.trim(), mode: "insensitive" } }`
- **Aggregations (`getProductStats`):**
  - `prisma.product.aggregate({ _count, _avg, _max, _min, _sum })` computes metrics directly inside PostgreSQL.
- **Grouping (`groupByPrice`):**
  - `prisma.product.groupBy({ by: ["price"], _count: { id: true }, orderBy: { price: "asc" } })` groups rows by price and counts items per price.
- **Handling Prisma Record-Not-Found (`P2025`):**
  - Checking `error.code === "P2025"` in `updateProduct` and `deleteProduct` catches missing IDs gracefully.

---

## 7. Real Bugs & Pitfalls Solved During This Project

1. **`P1012` Schema Error:** Referenced `Category[]` on `product` before defining `model Category` in `schema.prisma`.
2. **`Cannot find name 'process'` in `prisma7.config.ts`:** Solved by installing `@types/node` as a devDependency and adding `/// <reference types="node" />` at the top of `prisma7.config.ts`.
3. **Missing Router Export & Unmounted Routes:** Remember to `export default router` in route files AND mount them with `app.use(...)` in `index.js`.
4. **Path / Extension Errors (`ERR_MODULE_NOT_FOUND`):** Fixed missing `.js` extension (`./configs/db` → `./configs/db.js`) and folder typo (`../configs/db.js` vs `../config/db.js`).
5. **Prisma CLI Flag Typo:** `npx prisma migrate dev -name user` fails because single-dash `-name` is parsed as `-n ame`; always use `--name user`.
6. **Git Hygiene:** Kept `.env*`, `node_modules/`, `/generated/prisma/`, and AI tool directories (`.agents/`, `.claude/`, `.windsurf/`) inside `server/.gitignore`.
