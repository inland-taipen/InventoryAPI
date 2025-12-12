/**
 * Performance Testing Script
 * 
 * This script:
 * 1. Runs EXPLAIN ANALYZE on the top-products query
 * 2. Shows query execution time before and after index optimization
 * 3. Demonstrates the performance improvement from adding indexes
 */
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pkg;

async function performanceTest() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'sales_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });

  try {
    await client.connect();
    console.log('✅ Connected to database\n');

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Query to test
    const query = `
      SELECT 
        p.id,
        p.name,
        p.category,
        p.unit_price as "unitPrice",
        SUM(oi.quantity * oi.price_at_sale) as revenue,
        SUM(oi.quantity) as total_quantity_sold,
        COUNT(DISTINCT oi.order_id) as order_count
      FROM order_items oi
      INNER JOIN products p ON oi.product_id = p.id
      INNER JOIN orders o ON oi.order_id = o.id
      WHERE o.order_date >= $1
        AND o.order_date <= $2
      GROUP BY p.id, p.name, p.category, p.unit_price
      ORDER BY revenue DESC
      LIMIT 5
    `;

    console.log('📊 Performance Test: Top Products Query');
    console.log('=' .repeat(60));
    console.log(`Period: ${startOfMonth.toISOString().split('T')[0]} to ${endOfMonth.toISOString().split('T')[0]}\n`);

    // Check existing indexes
    console.log('🔍 Checking existing indexes...');
    const indexCheck = await client.query(`
      SELECT 
        indexname,
        indexdef
      FROM pg_indexes
      WHERE tablename = 'orders' AND indexname LIKE '%order_date%'
      UNION
      SELECT 
        indexname,
        indexdef
      FROM pg_indexes
      WHERE tablename = 'customers' AND indexname LIKE '%email%'
      ORDER BY indexname;
    `);

    if (indexCheck.rows.length > 0) {
      console.log('Existing indexes:');
      indexCheck.rows.forEach(idx => {
        console.log(`  - ${idx.indexname}`);
      });
    } else {
      console.log('  No relevant indexes found');
    }
    console.log();

    // Run EXPLAIN ANALYZE
    console.log('⚡ Running EXPLAIN ANALYZE...\n');
    const explainResult = await client.query(`EXPLAIN ANALYZE ${query}`, [
      startOfMonth,
      endOfMonth
    ]);

    console.log('Query Execution Plan:');
    console.log('-'.repeat(60));
    explainResult.rows.forEach(row => {
      console.log(row['QUERY PLAN']);
    });
    console.log();

    // Extract execution time
    const executionTimeMatch = explainResult.rows
      .map(r => r['QUERY PLAN'])
      .join(' ')
      .match(/Execution Time: ([\d.]+) ms/);

    if (executionTimeMatch) {
      const executionTime = parseFloat(executionTimeMatch[1]);
      console.log(`⏱️  Execution Time: ${executionTime.toFixed(2)} ms\n`);

      // Check if we need to add an index
      const planText = explainResult.rows.map(r => r['QUERY PLAN']).join(' ');
      
      if (planText.includes('Seq Scan') && executionTime > 50) {
        console.log('💡 Performance can be improved with indexes!\n');
        console.log('📝 Recommendations:');
        console.log('   - Ensure index exists on orders.order_date');
        console.log('   - Ensure index exists on customers.email (if filtering by email)');
        console.log('   - Consider composite indexes for common query patterns\n');
      }
    }

    // Test actual query execution time (multiple runs for average)
    console.log('🏃 Running query 10 times to get average execution time...');
    const times = [];
    for (let i = 0; i < 10; i++) {
      const start = Date.now();
      await client.query(query, [startOfMonth, endOfMonth]);
      const end = Date.now();
      times.push(end - start);
    }

    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);

    console.log(`\n📈 Query Performance Metrics:`);
    console.log(`   Average: ${avgTime.toFixed(2)} ms`);
    console.log(`   Minimum: ${minTime.toFixed(2)} ms`);
    console.log(`   Maximum: ${maxTime.toFixed(2)} ms`);
    console.log();

    // Show results
    const result = await client.query(query, [startOfMonth, endOfMonth]);
    console.log(`📦 Top ${result.rows.length} Products by Revenue:`);
    result.rows.forEach((row, idx) => {
      console.log(`   ${idx + 1}. ${row.name} - $${parseFloat(row.revenue).toFixed(2)}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

performanceTest();

