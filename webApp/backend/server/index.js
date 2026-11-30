import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import products from '../../data/products.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const carts = new Map();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Session-Id');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const sessionId = (req) => req.header('X-Session-Id') || 'demo-session';
const getCart = (req) => {
  const id = sessionId(req);
  if (!carts.has(id)) carts.set(id, []);
  return carts.get(id);
};
const publicCart = (items) => ({ items, itemCount: items.reduce((sum, item) => sum + item.quantity, 0), subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0) });
const error = (res, status, message) => res.status(status).json({ error: message });

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'voltora-api', products: products.length }));
app.get('/api/categories', (_req, res) => res.json([...new Set(products.map((product) => product.category))]));
app.get('/api/products', (req, res) => {
  const { category, sort = 'featured', limit = 60, offset = 0 } = req.query;
  let result = category ? products.filter((product) => product.category.toLowerCase() === String(category).toLowerCase()) : [...products];
  if (sort === 'price-asc') result.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') result.sort((a, b) => b.price - a.price);
  if (sort === 'rating') result.sort((a, b) => b.rating - a.rating);
  const start = Math.max(Number.parseInt(offset, 10) || 0, 0);
  const take = Math.min(Math.max(Number.parseInt(limit, 10) || 60, 1), 100);
  res.json({ products: result.slice(start, start + take), total: result.length, offset: start, limit: take });
});
app.get('/api/products/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ products: [], total: 0, query: q });
  const result = products.filter((product) => [product.name, product.category, product.description].some((value) => value.toLowerCase().includes(q)));
  res.json({ products: result, total: result.length, query: q });
});
app.get('/api/products/:id', (req, res) => {
  const product = products.find((item) => item.id === req.params.id);
  return product ? res.json(product) : error(res, 404, 'Product not found');
});
app.get('/api/cart', (req, res) => res.json(publicCart(getCart(req))));
app.post('/api/cart', (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  const product = products.find((item) => item.id === productId);
  const amount = Number(quantity);
  if (!product) return error(res, 404, 'Product not found');
  if (!Number.isInteger(amount) || amount < 1 || amount > 20) return error(res, 400, 'Quantity must be an integer between 1 and 20');
  const cart = getCart(req);
  const existing = cart.find((item) => item.productId === productId);
  if (existing) existing.quantity = Math.min(existing.quantity + amount, 20);
  else cart.push({ productId, name: product.name, price: product.price, image: product.image, quantity: amount });
  res.status(201).json(publicCart(cart));
});
app.delete('/api/cart/:id', (req, res) => {
  const cart = getCart(req);
  const index = cart.findIndex((item) => item.productId === req.params.id);
  if (index === -1) return error(res, 404, 'Cart item not found');
  cart.splice(index, 1);
  res.json(publicCart(cart));
});
app.post('/api/checkout', (req, res) => {
  const { email, name, address } = req.body || {};
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return error(res, 400, 'A valid email is required');
  if (!name || String(name).trim().length < 2) return error(res, 400, 'A full name is required');
  if (!address || String(address).trim().length < 8) return error(res, 400, 'A delivery address is required');
  const cart = getCart(req);
  if (!cart.length) return error(res, 400, 'Your cart is empty');
  const order = { orderId: `VLT-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`, createdAt: new Date().toISOString(), customer: { name, email, address }, ...publicCart(cart) };
  carts.set(sessionId(req), []);
  res.status(201).json(order);
});

const clientPath = path.resolve(__dirname, '../dist');
app.use(express.static(clientPath));
app.use((_req, res) => res.sendFile(path.join(clientPath, 'index.html')));
app.listen(PORT, HOST, () => console.log(`Voltora listening on http://${HOST}:${PORT}`));
