import express from 'express';
import { PrismaClient } from '@prisma/client';

/**
 * Analytics Routes
 * Handles complex analytical queries on sales data
 */
export default function analyticsRoutes(prisma) {
  const router = express.Router();

  /**
   * GET /analytics/top-products
   * 
   * Returns the top 5 selling products by revenue for the current month.
   * This is a complex query that joins order_items, products, and orders tables.
   * 
   * Query Logic:
   * - Filters orders by current month
   * - Joins order_items with products and orders
   * - Calculates revenue (quantity * price_at_sale) for each product
   * - Groups by product and sums revenue
   * - Orders by total revenue descending
   * - Limits to top 5
   */
  router.get('/top-products', async (req, res, next) => {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      // Complex SQL query using Prisma's raw query for optimal performance
      const topProducts = await prisma.$queryRaw`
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
        WHERE o.order_date >= ${startOfMonth}
          AND o.order_date <= ${endOfMonth}
        GROUP BY p.id, p.name, p.category, p.unit_price
        ORDER BY revenue DESC
        LIMIT 5
      `;

      // Format the response
      const formattedResults = topProducts.map(product => ({
        productId: Number(product.id),
        productName: product.name,
        category: product.category,
        unitPrice: Number(product.unitPrice),
        revenue: Number(product.revenue),
        totalQuantitySold: Number(product.total_quantity_sold),
        orderCount: Number(product.order_count),
        period: {
          month: now.getMonth() + 1,
          year: now.getFullYear(),
          startDate: startOfMonth.toISOString().split('T')[0],
          endDate: endOfMonth.toISOString().split('T')[0]
        }
      }));

      res.json({
        success: true,
        data: formattedResults,
        meta: {
          period: {
            month: now.getMonth() + 1,
            year: now.getFullYear(),
            startDate: startOfMonth.toISOString().split('T')[0],
            endDate: endOfMonth.toISOString().split('T')[0]
          },
          totalProducts: formattedResults.length
        }
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

