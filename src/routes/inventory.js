import express from 'express';
import { PrismaClient } from '@prisma/client';

/**
 * Inventory Routes
 * Handles inventory management with database transactions
 */
export default function inventoryRoutes(prisma) {
  const router = express.Router();

  /**
   * POST /inventory/update
   * 
   * Updates product stock levels using database transactions.
   * 
   * Transaction ensures:
   * - All updates succeed together, or all fail together (ACID compliance)
   * - Data integrity is maintained even if an error occurs mid-update
   * - Rollback occurs automatically if any update fails
   * 
   * Request Body:
   * {
   *   "updates": [
   *     { "productId": 1, "stockChange": 10 },  // Add 10 units
   *     { "productId": 2, "stockChange": -5 }   // Remove 5 units
   *   ]
   * }
   */
  router.post('/update', async (req, res, next) => {
    const { updates } = req.body;

    // Validate request
    if (!updates || !Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request. Expected "updates" array with productId and stockChange fields.'
      });
    }

    // Validate each update
    for (const update of updates) {
      if (!update.productId || typeof update.stockChange !== 'number') {
        return res.status(400).json({
          success: false,
          error: 'Each update must have "productId" (number) and "stockChange" (number) fields.'
        });
      }
    }

    try {
      // Use Prisma transaction to ensure all updates succeed or all fail
      const result = await prisma.$transaction(async (tx) => {
        const updateResults = [];

        for (const update of updates) {
          const { productId, stockChange } = update;

          // First, get current stock to validate
          const product = await tx.product.findUnique({
            where: { id: productId }
          });

          if (!product) {
            throw new Error(`Product with ID ${productId} not found`);
          }

          // Calculate new stock
          const newStock = product.stock + stockChange;

          // Validate stock cannot go negative
          if (newStock < 0) {
            throw new Error(
              `Insufficient stock for product ${productId} (${product.name}). ` +
              `Current stock: ${product.stock}, Attempted change: ${stockChange}`
            );
          }

          // Update stock
          const updatedProduct = await tx.product.update({
            where: { id: productId },
            data: { stock: newStock },
            select: {
              id: true,
              name: true,
              category: true,
              stock: true,
              unitPrice: true
            }
          });

          updateResults.push({
            productId: updatedProduct.id,
            productName: updatedProduct.name,
            category: updatedProduct.category,
            previousStock: product.stock,
            stockChange: stockChange,
            newStock: updatedProduct.stock,
            unitPrice: Number(updatedProduct.unitPrice)
          });
        }

        return updateResults;
      }, {
        // Transaction options
        maxWait: 5000, // Maximum time to wait for a transaction slot
        timeout: 10000, // Maximum time the transaction can run
      });

      res.json({
        success: true,
        message: `Successfully updated ${result.length} product(s)`,
        data: result,
        meta: {
          updatedAt: new Date().toISOString(),
          totalUpdates: result.length
        }
      });
    } catch (error) {
      // Transaction automatically rolls back on error
      console.error('Transaction error:', error);
      
      if (error.message.includes('not found') || error.message.includes('Insufficient stock')) {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }

      next(error);
    }
  });

  /**
   * GET /inventory/products
   * 
   * Get all products with their current stock levels
   */
  router.get('/products', async (req, res, next) => {
    try {
      const products = await prisma.product.findMany({
        select: {
          id: true,
          name: true,
          category: true,
          unitPrice: true,
          stock: true,
          updatedAt: true
        },
        orderBy: {
          name: 'asc'
        }
      });

      res.json({
        success: true,
        data: products.map(p => ({
          ...p,
          unitPrice: Number(p.unitPrice)
        })),
        meta: {
          totalProducts: products.length,
          totalInStock: products.reduce((sum, p) => sum + p.stock, 0)
        }
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

