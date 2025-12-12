# API Endpoints Reference

## Base URL
```
http://localhost:3000
```

## Available Endpoints

### 1. Health Check
**GET** `/health`

Check if the API is running and database is connected.

**Example:**
```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-12-12T17:16:54.701Z",
  "database": "connected"
}
```

---

### 2. Analytics - Top Products
**GET** `/analytics/top-products`

Get top 5 selling products by revenue for the current month.

**Example:**
```bash
curl http://localhost:3000/analytics/top-products
```

**Response:**
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "period": {...},
    "totalProducts": 5
  }
}
```

---

### 3. Inventory - Get All Products
**GET** `/inventory/products`

Get all products with their current stock levels.

**Example:**
```bash
curl http://localhost:3000/inventory/products
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Product Name",
      "category": "Category",
      "unitPrice": 99.99,
      "stock": 50,
      "updatedAt": "2025-12-12T..."
    }
  ],
  "meta": {
    "totalProducts": 23,
    "totalInStock": 80
  }
}
```

---

### 4. Inventory - Update Stock (Transaction)
**POST** `/inventory/update`

Update product stock levels using database transactions.

**Example:**
```bash
curl -X POST http://localhost:3000/inventory/update \
  -H "Content-Type: application/json" \
  -d '{
    "updates": [
      {"productId": 1, "stockChange": 10},
      {"productId": 2, "stockChange": -5}
    ]
  }'
```

**Request Body:**
```json
{
  "updates": [
    {
      "productId": 1,
      "stockChange": 10
    }
  ]
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Successfully updated 1 product(s)",
  "data": [
    {
      "productId": 1,
      "productName": "Product Name",
      "category": "Category",
      "previousStock": 50,
      "stockChange": 10,
      "newStock": 60,
      "unitPrice": 99.99
    }
  ],
  "meta": {
    "updatedAt": "2025-12-12T...",
    "totalUpdates": 1
  }
}
```

**Response (Error - Insufficient Stock):**
```json
{
  "success": false,
  "error": "Insufficient stock for product 1 (Product Name). Current stock: 50, Attempted change: -100"
}
```

---

## Common Errors

### 404 - Route Not Found
If you get `{"error":"Route not found"}`, check:
- ✅ URL is correct (case-sensitive)
- ✅ HTTP method is correct (GET vs POST)
- ✅ No trailing slashes (use `/inventory/products` not `/inventory/products/`)
- ✅ Server is running on port 3000

### 400 - Bad Request
- Missing or invalid request body
- Invalid productId or stockChange values
- Insufficient stock (for negative stockChange)

### 500 - Internal Server Error
- Database connection issue
- Prisma client not generated
- Missing environment variables

