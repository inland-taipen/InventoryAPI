/**
 * Migration script to add stock column to products table
 * Run this once to add the stock column if it doesn't exist
 */
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pkg;

async function addStockColumn() {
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

    // Check if stock column exists
    const checkResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='products' AND column_name='stock';
    `);

    if (checkResult.rows.length > 0) {
      console.log('ℹ️  Stock column already exists');
      return;
    }

    // Add stock column
    await client.query(`
      ALTER TABLE products 
      ADD COLUMN stock INTEGER DEFAULT 0 NOT NULL;
    `);

    console.log('✅ Successfully added stock column to products table');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

addStockColumn();

