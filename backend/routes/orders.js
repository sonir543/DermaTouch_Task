const express = require('express');
const { body, validationResult, param } = require('express-validator');
const { database } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All order routes require authentication
router.use(authenticateToken);

// Get user's orders
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let sql = `
      SELECT 
        o.*,
        COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id = ?
    `;
    
    const params = [req.user.id];

    if (status) {
      sql += ' AND o.status = ?';
      params.push(status);
    }

    sql += ' GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const orders = await database.query(sql, params);

    // Get total count
    let countSql = 'SELECT COUNT(*) as total FROM orders WHERE user_id = ?';
    const countParams = [req.user.id];

    if (status) {
      countSql += ' AND status = ?';
      countParams.push(status);
    }

    const countResult = await database.get(countSql, countParams);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: countResult.total,
          pages: Math.ceil(countResult.total / limitNum)
        }
      }
    });

  } catch (error) {
    console.error('Orders fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get single order with items
router.get('/:orderId', [
  param('orderId').isInt({ min: 1 }).withMessage('Order ID must be a positive integer')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { orderId } = req.params;

    // Get order details
    const order = await database.get(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, req.user.id]
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Get order items
    const orderItems = await database.query(`
      SELECT 
        oi.*,
        p.name as product_name,
        p.description as product_description,
        p.image_url as product_image
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
      ORDER BY oi.created_at
    `, [orderId]);

    res.json({
      success: true,
      data: {
        order: {
          ...order,
          items: orderItems
        }
      }
    });

  } catch (error) {
    console.error('Order fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Create new order (checkout)
router.post('/checkout', [
  body('shipping_address').trim().isLength({ min: 10 }).withMessage('Shipping address must be at least 10 characters long'),
  body('payment_method').isIn(['credit_card', 'debit_card', 'paypal', 'cash_on_delivery']).withMessage('Invalid payment method')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { shipping_address, payment_method } = req.body;

    // Get cart items
    const cartItems = await database.query(`
      SELECT 
        c.*,
        p.name as product_name,
        p.price as product_price,
        p.stock_quantity
      FROM cart c
      JOIN products p ON c.product_id = p.id
      WHERE c.user_id = ? AND p.is_active = 1
    `, [req.user.id]);

    if (cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is empty'
      });
    }

    // Check stock availability for all items
    for (const item of cartItems) {
      if (item.quantity > item.stock_quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.product_name}. Only ${item.stock_quantity} available.`
        });
      }
    }

    // Calculate total amount
    const subtotal = cartItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.product_price)), 0);
    const tax = subtotal * 0.08; // 8% tax
    const total = subtotal + tax;

    try {
      // Start transaction (SQLite doesn't support transactions in the same way, but we'll do it step by step)
      
      // Create order
      const orderResult = await database.run(`
        INSERT INTO orders (user_id, total_amount, status, shipping_address, payment_method)
        VALUES (?, ?, 'pending', ?, ?)
      `, [req.user.id, total.toFixed(2), shipping_address, payment_method]);

      const orderId = orderResult.id;

      // Create order items and update stock
      for (const item of cartItems) {
        // Add order item
        await database.run(`
          INSERT INTO order_items (order_id, product_id, quantity, price)
          VALUES (?, ?, ?, ?)
        `, [orderId, item.product_id, item.quantity, item.product_price]);

        // Update product stock
        await database.run(`
          UPDATE products 
          SET stock_quantity = stock_quantity - ?
          WHERE id = ?
        `, [item.quantity, item.product_id]);
      }

      // Clear cart
      await database.run('DELETE FROM cart WHERE user_id = ?', [req.user.id]);

      // Get created order with items
      const newOrder = await database.get(
        'SELECT * FROM orders WHERE id = ?',
        [orderId]
      );

      const orderItems = await database.query(`
        SELECT 
          oi.*,
          p.name as product_name,
          p.image_url as product_image
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [orderId]);

      res.status(201).json({
        success: true,
        message: 'Order placed successfully',
        data: {
          order: {
            ...newOrder,
            items: orderItems
          }
        }
      });

    } catch (transactionError) {
      console.error('Transaction error:', transactionError);
      res.status(500).json({
        success: false,
        message: 'Failed to process order',
        error: process.env.NODE_ENV === 'development' ? transactionError.message : undefined
      });
    }

  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process checkout',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update order status (for admin use, but included for completeness)
router.put('/:orderId/status', [
  param('orderId').isInt({ min: 1 }).withMessage('Order ID must be a positive integer'),
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid status')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { orderId } = req.params;
    const { status } = req.body;

    // Check if order exists and belongs to user
    const order = await database.get(
      'SELECT id, status as current_status FROM orders WHERE id = ? AND user_id = ?',
      [orderId, req.user.id]
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update order status
    await database.run(
      'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, orderId]
    );

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: { status }
    });

  } catch (error) {
    console.error('Order status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Cancel order
router.put('/:orderId/cancel', [
  param('orderId').isInt({ min: 1 }).withMessage('Order ID must be a positive integer')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { orderId } = req.params;

    // Check if order exists and belongs to user
    const order = await database.get(
      'SELECT id, status FROM orders WHERE id = ? AND user_id = ?',
      [orderId, req.user.id]
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order can be cancelled
    if (['shipped', 'delivered', 'cancelled'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.status}`
      });
    }

    // Get order items to restore stock
    const orderItems = await database.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      [orderId]
    );

    // Restore stock for each item
    for (const item of orderItems) {
      await database.run(
        'UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // Update order status to cancelled
    await database.run(
      'UPDATE orders SET status = "cancelled", updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [orderId]
    );

    res.json({
      success: true,
      message: 'Order cancelled successfully'
    });

  } catch (error) {
    console.error('Order cancellation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get order statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await database.query(`
      SELECT 
        status,
        COUNT(*) as count,
        COALESCE(SUM(total_amount), 0) as total_value
      FROM orders 
      WHERE user_id = ?
      GROUP BY status
    `, [req.user.id]);

    const totalOrders = await database.get(
      'SELECT COUNT(*) as total FROM orders WHERE user_id = ?',
      [req.user.id]
    );

    const totalSpent = await database.get(
      'SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE user_id = ? AND status != "cancelled"',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        ordersByStatus: stats,
        totalOrders: totalOrders.total,
        totalSpent: parseFloat(totalSpent.total)
      }
    });

  } catch (error) {
    console.error('Order stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;