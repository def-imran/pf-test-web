# Voltora

Voltora is a fictional, full-stack electronics retailer built as a realistic demonstration target for professional performance testing. It uses React, Vite, Tailwind CSS, Express and a local JSON catalog. There is no database and no real payment processing.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

The storefront runs at `http://localhost:5173` and the API runs at `http://localhost:3001`. For a production-style single process:

```bash
npm run build
npm start
```

The server then serves the built frontend and API from `http://localhost:3001`.

## API

All endpoints are under `/api`. Carts are keyed by the `X-Session-Id` header; the frontend generates and persists one in local storage.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service health and catalog count |
| GET | `/api/products` | Catalog; supports `category`, `sort`, `limit`, `offset` |
| GET | `/api/products/:id` | Product detail by predictable ID |
| GET | `/api/categories` | Available categories |
| GET | `/api/products/search?q=phone` | Catalog search |
| POST | `/api/cart` | Add `{ "productId": "smp-001", "quantity": 1 }` |
| GET | `/api/cart` | Current session cart |
| DELETE | `/api/cart/:id` | Remove an item by product ID |
| POST | `/api/checkout` | Simulated checkout; accepts `email`, `name`, `address` |

Successful mutations return the updated cart or order. Validation errors use `400`, missing products/cart items use `404`, and successful creation uses `201`.

## Performance testing

For an isolated test environment, deploy this application as a Node.js service with `npm run build` as the build command and `npm start` as the start command. Set `PORT` if your hosting platform supplies one. Keep the environment isolated from production users and use a dedicated `X-Session-Id` per virtual user in Gatling.

Suggested HTTP journeys:

1. `GET /api/health`
2. `GET /api/products?limit=60`
3. `GET /api/products/smp-001`
4. `GET /api/products/search?q=pro`
5. `POST /api/cart` with `X-Session-Id`
6. `GET /api/cart`
7. `POST /api/checkout`

Product data lives in [`data/products.json`](./data/products.json). Generated local imagery lives in [`public/images/`](./public/images/).
