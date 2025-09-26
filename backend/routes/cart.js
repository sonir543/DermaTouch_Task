const express = require('express');
const { body, validationResult, param } = require('express-validator');
const { database } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All cart routes require authentication
router.use(authenticateToken);

// Get user's cart
router.get('/', async (req, res) => {
  try {
    const cartItems = await database.query(`
      SELECT 
        c.*,
        p.name as product_name,
        p.description as product_description,
        p.price as product_price,
        p.image_url as product_image,
        p.stock_quantity,
        (c.quantity * p.price) as item_total
      FROM cart c
      JOIN products p ON c.product_id = p.id
      WHERE c.user_id = ? AND p.is_active = 1
      ORDER BY c.created_at DESC
    `, [req.user.id]);

    // Calculate cart totals
    const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.item_total), 0);
    const tax = subtotal * 0.08; // 8% tax
    const total = subtotal + tax;

    res.json({
      success: true,
      data: {
        items: cartItems,
        summary: {
          itemCount: cartItems.length,
          subtotal: parseFloat(subtotal.toFixed(2)),
          tax: parseFloat(tax.toFixed(2)),
          total: parseFloat(total.toFixed(2))
        }
      }
    });

  } catch (error) {
    console.error('Cart fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cart',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Add item to cart
router.post('/add', [
  body('product_id').isInt({ min: 1 }).withMessage('Product ID must be a positive integer'),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99')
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

    const { product_id, quantity } = req.body;

    // Check if product exists and is active
    const product = await database.get(
      'SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND is_active = 1',
      [product_id]
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check stock availability
    if (product.stock_quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock_quantity} items available in stock`
      });
    }

    // Check if item already exists in cart
    const existingCartItem = await database.get(
      'SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?',
      [req.user.id, product_id]
    );

    if (existingCartItem) {
      // Update existing cart item
      const newQuantity = existingCartItem.quantity + quantity;
      
      if (newQuantity > product.stock_quantity) {
        return res.status(400).json({
          success: false,
          message: `Cannot add ${quantity} more items. Only ${product.stock_quantity - existingCartItem.quantity} more items available`
        });
      }

      await database.run(
        'UPDATE cart SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newQuantity, existingCartItem.id]
      );

      res.json({
        success: true,
        message: 'Cart updated successfully',
        data: { quantity: newQuantity }
      });
    } else {
      // Add new cart item
      const result = await database.run(
        'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, product_id, quantity]
      );

      res.status(201).json({
        success: true,
        message: 'Item added to cart successfully',
        data: { cart_id: result.id, quantity }
      });
    }

  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update cart item quantity
router.put('/update/:cartId', [
  param('cartId').isInt({ min: 1 }).withMessage('Cart ID must be a positive integer'),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99')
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

    const { cartId } = req.params;
    const { quantity } = req.body;

    // Check if cart item exists and belongs to user
    const cartItem = await database.get(`
      SELECT 
        c.id,
        c.product_id,
        c.quantity as current_quantity,
        p.stock_quantity,
        p.name as product_name
      FROM cart c
      JOIN products p ON c.product_id = p.id
      WHERE c.id = ? AND c.user_id = ? AND p.is_active = 1
    `, [cartId, req.user.id]);

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    // Check stock availability
    if (quantity > cartItem.stock_quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${cartItem.stock_quantity} items available in stock`
      });
    }

    // Update cart item
    await database.run(
      'UPDATE cart SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [quantity, cartId]
    );

    res.json({
      success: true,
      message: 'Cart item updated successfully',
      data: { quantity }
    });

  } catch (error) {
    console.error('Cart update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cart item',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Remove item from cart
router.delete('/remove/:cartId', [
  param('cartId').isInt({ min: 1 }).withMessage('Cart ID must be a positive integer')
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

    const { cartId } = req.params;

    // Check if cart item exists and belongs to user
    const cartItem = await database.get(
      'SELECT id FROM cart WHERE id = ? AND user_id = ?',
      [cartId, req.user.id]
    );

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    // Remove cart item
    await database.run('DELETE FROM cart WHERE id = ?', [cartId]);

    res.json({
      success: true,
      message: 'Item removed from cart successfully'
    });

  } catch (error) {
    console.error('Cart remove error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove item from cart',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Clear entire cart
router.delete('/clear', async (req, res) => {
  try {
    await database.run('DELETE FROM cart WHERE user_id = ?', [req.user.id]);

    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });

  } catch (error) {
    console.error('Cart clear error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get cart item count
router.get('/count', async (req, res) => {
  try {
    const result = await database.get(
      'SELECT COUNT(*) as count FROM cart WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: { count: result.count }
    });

  } catch (error) {
    console.error('Cart count error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get cart count',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;