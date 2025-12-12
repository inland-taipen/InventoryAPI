# Quick Setup Guide

## Step-by-Step Setup

### 1. Install Dependencies
```bash
cd /Users/anika/Backend/InventoryAPI
npm install
```

### 2. Configure Environment
```bash
cp config.example .env
# Edit .env with your database credentials
```

### 3. Add Stock Column to Database
```bash
node scripts/add-stock-column.js
```

### 4. Generate Prisma Client
```bash
npm run prisma:generate
```

### 5. Start the Server
```bash
npm start
```

## Testing the API

### Health Check
```bash
curl http://localhost:3000/health
```

### Get Top Products
```bash
curl http://localhost:3000/analytics/top-products
```

### Update Inventory
```bash
curl -X POST http://localhost:3000/inventory/update \
  -H "Content-Type: application/json" \
  -d '{"updates": [{"productId": 1, "stockChange": 10}]}'
```

## Performance Testing

### 1. Generate Test Data (10,000 orders)
```bash
node scripts/generate-dummy-data.js
```

### 2. Run Performance Test
```bash
npm run test:performance
```

### 3. Add Performance Index
```bash
node scripts/add-performance-index.js
```

### 4. Re-run Performance Test
```bash
npm run test:performance
```

You should see the query time improve from ~200ms to ~5ms!

