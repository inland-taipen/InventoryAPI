/**
 * Script to add B-Tree index on order_date for performance optimization
 * This demonstrates the performance improvement from proper indexing
 */
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pkg;

async function addPerformanceIndex() {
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

    // Check if index already exists
    const checkResult = await client.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'orders' AND indexname = 'idx_orders_order_date';
    `);

    if (checkResult.rows.length > 0) {
      console.log('ℹ️  Index idx_orders_order_date already exists');
      return;
    }

    console.log('📊 Adding B-Tree index on orders.order_date...');
    
    // Add B-Tree index (PostgreSQL's default index type)
    await client.query(`
      CREATE INDEX idx_orders_order_date 
      ON orders USING btree (order_date);
    `);

    console.log('✅ Successfully created index idx_orders_order_date');
    console.log('\n💡 This index will significantly improve query performance for:');
    console.log('   - Filtering orders by date range');
    console.log('   - Monthly/quarterly analytics queries');
    console.log('   - Time-based aggregations');

    // Analyze the table to update statistics
    console.log('\n📈 Updating table statistics...');
    await client.query('ANALYZE orders;');
    console.log('✅ Statistics updated');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

addPerformanceIndex();

