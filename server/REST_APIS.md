# REST API Documentation

**Base URL:** `http://localhost:8000` (configured via `PORT` in `server/.env`)  
**Content-Type:** `application/json`

---

## Root Health Check

### `GET /`
Verifies that the Express server is running.

- **Success Response (`200 OK`):**
  ```json
  "Hello from Server"
  ```

---

## Product & Category APIs (`/product`)

Defined in `server/routes/product.route.js` and handled in `server/controllers/product.controller.js`.

### 1. Create Product
`POST /product/create`

Creates a new product record.

- **Request Body:**
  ```json
  {
    "name": "Wireless Mouse",
    "price": 24.99
  }
  ```
- **Validation:** Returns `400` if `name` is missing or `price === undefined`.
- **Success Response (`201 Created`):**
  ```json
  {
    "id": 2,
    "name": "Wireless Mouse",
    "price": 24.99,
    "createdAt": "2026-12-30T18:40:24.114Z"
  }
  ```

---

### 2. Get All Products
`GET /product/all`

Fetches all products in the database.

- **Success Response (`200 OK`):** Array of product objects.

---

### 3. Get Product by ID
`GET /product/get/:id`

Fetches a single product by its integer `id`.

- **URL Parameter:** `id` (number), e.g., `/product/get/1`
- **Success Response (`200 OK`):** Single product object.
- **Not Found Response (`400` in current implementation):**
  ```json
  { "message": "product not found" }
  ```
  > *Improvement note:* Returning `404` for "not found" and validating `Number.isNaN(id)` with `400` is the standard REST convention.

---

### 4. Update Product
`PUT /product/update/:id`

Updates `name` and/or `price` of an existing product.

- **URL Parameter:** `id` (number), e.g., `/product/update/2`
- **Request Body (partial fields allowed):**
  ```json
  {
    "name": "Ergonomic Mouse",
    "price": 29.99
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "message": "product updated",
    "product": {
      "id": 2,
      "name": "Ergonomic Mouse",
      "price": 29.99,
      "createdAt": "2026-12-30T18:40:24.114Z"
    }
  }
  ```
- **Error Handling:** Catches Prisma `P2025` when the product ID does not exist (currently returns `500`; `404` is recommended).

---

### 5. Delete Product
`DELETE /product/delete/:id`

Deletes a product by `id`.

- **URL Parameter:** `id` (number), e.g., `/product/delete/2`
- **Success Response (`200 OK`):**
  ```json
  {
    "message": "product deleted",
    "product": { "id": 2, "name": "Wireless Mouse", "price": 24.99, "createdAt": "..." }
  }
  ```
- **Error Handling:** Catches Prisma `P2025` when the product ID does not exist.

---

### 6. Filter, Sort & Paginate Products
`GET /product/filter`

Returns products with `price >= minPrice`, sorted ascending by `price`, with pagination.

- **Query Parameters (all optional):**
  - `price` (default `0`) — minimum price (`gte`)
  - `page` (default `1`) — page number
  - `limit` (default `6`) — items per page
- **Example:** `GET /product/filter?price=30&page=1&limit=2`
- **Success Response (`200 OK`):** Array of up to `limit` matching products sorted by `price` ascending.

---

### 7. Search Products by Name
`GET /product/searching`

Case-insensitive substring search on `product.name`.

- **Query Parameter (required):** `name` (string), e.g., `GET /product/searching?name=mouse`
- **Validation:** Returns `400` if `name` is empty or whitespace.
- **Success Response (`200 OK`):** Array of matching products.

---

### 8. Get Product Price Statistics
`GET /product/get-stats`

Uses Prisma `aggregate` to compute count, average, maximum, minimum, and sum of `price` across all products.

- **Success Response (`200 OK`):**
  ```json
  {
    "_count": { "id": 6 },
    "_avg": { "price": 13385.745 },
    "_max": { "price": 80000 },
    "_min": { "price": 24.99 },
    "_sum": { "price": 80314.47 }
  }
  ```

---

### 9. Group Products by Price
`GET /product/groupby`

Uses Prisma `groupBy` to group products by `price` (ascending) and return the count of products at each price.

- **Success Response (`200 OK`):**
  ```json
  [
    { "_count": { "id": 1 }, "price": 24.99 },
    { "_count": { "id": 1 }, "price": 34 }
  ]
  ```

---

### 10. Create Category
`POST /product/create-category`

Creates a new `Category` record.

- **Request Body:**
  ```json
  {
    "name": "Electronics"
  }
  ```
- **Validation:** Returns `400` if `name` is missing.
- **Success Response (`201 Created`):**
  ```json
  {
    "message": "Category added",
    "category": { "id": 1, "name": "Electronics" }
  }
  ```

---

### 11. Assign Categories to a Product (M:N)
`PUT /product/update-categories`

Connects one or more existing categories to an existing product and returns the product including its `categories`.

- **Request Body:**
  ```json
  {
    "productId": 2,
    "categoryIds": [1, 2]
  }
  ```
- **Validation:** Returns `400` if `productId` or `categoryIds` is missing.
- **Success Response (`200 OK`):** Product object with nested `categories: [...]`.

---

## User & Profile APIs (`/user`)

Defined in `server/routes/user.route.js` and handled in `server/controllers/user.controller.js`.

### 1. Create User
`POST /user/create`

Creates a new user with a generated `cuid()` ID.

- **Request Body:**
  ```json
  {
    "name": "Ayan Kundu",
    "email": "ayan@example.com",
    "age": 22
  }
  ```
  (`age` is optional)
- **Validation:** Returns `400` if `name` or `email` is missing.
- **Success Response (`201 Created`):** Created `User` object.

---

### 2. Get All Users with Orders (1:N via `select`)
`GET /user/all`

Fetches all users selecting only `name`, `email`, and their `order` list (`id`, `total`).

- **Success Response (`200 OK`):**
  ```json
  [
    {
      "name": "Ayan Kundu",
      "email": "ayan@example.com",
      "order": [
        { "id": "550e8400-e29b-41d4-a716-446655440000", "total": 104.49 }
      ]
    }
  ]
  ```

---

### 3. Create Profile for User (1:1)
`POST /user/create-profile`

Creates a `Profile` and connects it to an existing `User` via `userId`.

- **Request Body:**
  ```json
  {
    "bio": "Full-stack PERN developer",
    "userId": "cm4abc123..."
  }
  ```
- **Validation:** Returns `400` if `bio` or `userId` is missing.
- **Success Response (`201 Created`):** Created `Profile` object.

---

### 4. Get All Users with Profile (1:1 via `include`)
`GET /user/all-profile`

Fetches all users and includes their linked `profile` object (`null` if none exists).

- **Success Response (`200 OK`):** Array of `User` objects with `profile`.

---

## Order APIs (`/order`)

Defined in `server/routes/order.route.js` and handled in `server/controllers/order.controller.js`.

### 1. Create Order (1:N)
`POST /order/create`

Creates an `Order` with a generated `uuid()` ID and connects it to an existing `User`.

- **Request Body:**
  ```json
  {
    "total": 104.49,
    "userId": "cm4abc123..."
  }
  ```
- **Validation:** Returns `400` if `!total || !userId`.
  > *Improvement note:* Checking `total === undefined` (like in `createProduct`) is safer than `!total` if a `0` total order is ever valid.
- **Success Response (`201 Created`):** Created `Order` object (`id`, `total`, `userId`).
