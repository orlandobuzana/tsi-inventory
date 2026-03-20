# TSI Inventory Management
### The Smile Institute – Dental Supply Tracker

Built with the MERN stack: **MongoDB · Express · React · Node.js**

---

## Features

- **Full product catalog** — name, SKU, category, supplier, price, quantity
- **Expiry & batch tracking** — expiry dates, batch numbers, serial numbers
- **Storage location** — text location + optional location photo
- **Product photos** — upload and display product images
- **Low stock alerts** — configurable threshold per product, banner alerts
- **Search & filter** — search by name, SKU, supplier; filter by category and stock status
- **CSV export** — download full inventory spreadsheet
- **Soft delete** — products are archived, not permanently removed

---

## Project structure

```
tsi-inventory/
├── server/           ← Node + Express API
│   ├── models/       ← Mongoose schemas
│   ├── controllers/  ← Business logic
│   ├── routes/       ← Express routes
│   ├── uploads/      ← Uploaded images (gitignored)
│   └── index.js      ← Server entry point
├── client/           ← React frontend
│   └── src/
│       ├── pages/    ← Dashboard
│       ├── components/ ← ProductForm
│       ├── hooks/    ← useProducts
│       └── utils/    ← API client
└── package.json      ← Root (runs both concurrently)
```

---

## Setup

### 1. Install MongoDB
- Download: https://www.mongodb.com/try/download/community
- Or use MongoDB Atlas (free cloud): https://cloud.mongodb.com

### 2. Configure environment
Edit `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/tsi-inventory
# For Atlas: mongodb+srv://<user>:<pass>@cluster.mongodb.net/tsi-inventory
```

### 3. Install all dependencies
```bash
npm run install-all
```

### 4. Run in development
```bash
npm run dev
```
- React frontend: http://localhost:3000
- API server:     http://localhost:5000

---

## API endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET | /api/products | List products (with search/filter/pagination) |
| GET | /api/products/:id | Single product |
| POST | /api/products | Create product (multipart/form-data) |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Soft delete product |
| GET | /api/products/export/csv | Download CSV export |

### Query parameters for GET /api/products
| Param | Example | Description |
|-------|---------|-------------|
| search | `?search=gloves` | Search name, SKU, supplier |
| category | `?category=PPE` | Filter by category |
| stockStatus | `?stockStatus=low_stock` | `in_stock`, `low_stock`, `out_of_stock` |
| page | `?page=2` | Pagination page |
| limit | `?limit=25` | Items per page (default 50) |

---

## Product fields

| Field | Type | Notes |
|-------|------|-------|
| name | String | Required |
| sku | String | Required, unique |
| category | String | e.g. PPE, Composites |
| description | String | |
| supplier | String | e.g. Patterson Dental |
| price | Number | |
| quantity | Number | Current stock count |
| lowStockThreshold | Number | Alert when qty ≤ this |
| expiryDate | Date | |
| batchNumber | String | |
| serialNumber | String | |
| storageLocation | String | e.g. Cabinet B, Shelf 2 |
| productImage | String | Uploaded file path |
| locationImage | String | Shelf/cabinet photo path |

---

## Production deployment

1. Build the React app: `cd client && npm run build`
2. Serve the build folder from Express:
   ```js
   app.use(express.static(path.join(__dirname, '../client/build')));
   app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../client/build/index.html')));
   ```
3. Set `NODE_ENV=production` in `.env`
4. Use a process manager like PM2: `pm2 start index.js`
