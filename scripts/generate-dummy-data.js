/**
 * Script to generate 10,000 dummy orders for performance testing
 * This simulates a large dataset to demonstrate query optimization
 */
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pkg;

async function generateDummyData() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'sales_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get existing customers and products
    const customers = await client.query('SELECT id FROM customers LIMIT 10');
    const products = await client.query('SELECT id, unit_price FROM products LIMIT 20');

    if (customers.rows.length === 0 || products.rows.length === 0) {
      console.error('❌ Need at least 10 customers and 20 products in the database');
      console.log('💡 Run the ETL pipeline first to populate the database');
      process.exit(1);
    }

    const customerIds = customers.rows.map(r => r.id);
    const productData = products.rows.map(r => ({ id: r.id, price: parseFloat(r.unit_price) }));

    console.log(`📊 Generating 10,000 dummy orders...`);
    console.log(`   Using ${customerIds.length} customers`);
    console.log(`   Using ${productData.length} products`);

    // Generate orders in batches for better performance
    const batchSize = 100;
    const totalOrders = 10000;
    let generated = 0;

    // Start transaction
    await client.query('BEGIN');

    try {
      for (let i = 0; i < totalOrders; i += batchSize) {
        const batch = [];
        const currentBatchSize = Math.min(batchSize, totalOrders - i);

        for (let j = 0; j < currentBatchSize; j++) {
          const customerId = customerIds[Math.floor(Math.random() * customerIds.length)];
          // Generate random date within last 3 months
          const daysAgo = Math.floor(Math.random() * 90);
          const orderDate = new Date();
          orderDate.setDate(orderDate.getDate() - daysAgo);

          // Generate 1-5 order items per order
          const numItems = Math.floor(Math.random() * 5) + 1;
          let totalAmount = 0;
          const items = [];

          for (let k = 0; k < numItems; k++) {
            const product = productData[Math.floor(Math.random() * productData.length)];
            const quantity = Math.floor(Math.random() * 10) + 1;
            const priceAtSale = product.price;
            totalAmount += quantity * priceAtSale;
            items.push({ productId: product.id, quantity, priceAtSale });
          }

          batch.push({ customerId, orderDate, totalAmount, items });
        }

        // Insert batch
        for (const order of batch) {
          // Insert order
          const orderResult = await client.query(
            `INSERT INTO orders (customer_id, order_date, total_amount) 
             VALUES ($1, $2, $3) RETURNING id`,
            [order.customerId, order.orderDate, order.totalAmount]
          );

          const orderId = orderResult.rows[0].id;

          // Insert order items
          for (const item of order.items) {
            await client.query(
              `INSERT INTO order_items (order_id, product_id, quantity, price_at_sale) 
               VALUES ($1, $2, $3, $4)`,
              [orderId, item.productId, item.quantity, item.priceAtSale]
            );
          }
        }

        generated += currentBatchSize;
        if (generated % 1000 === 0) {
          console.log(`   Generated ${generated}/${totalOrders} orders...`);
        }
      }

      await client.query('COMMIT');
      console.log(`✅ Successfully generated ${generated} orders with order items`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('❌ Error generating dummy data:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

generateDummyData();

