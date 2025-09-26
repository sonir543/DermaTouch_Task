const express = require('express');
const { query, validationResult, param } = require('express-validator');
const { database } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await database.query(
      'SELECT * FROM categories WHERE is_active = 1 ORDER BY name'
    );

    res.json({
      success: true,
      data: { categories }
    });

  } catch (error) {
    console.error('Categories fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get all products with optional filtering and search
router.get('/', [
  query('category_id').optional().isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
  query('search').optional().isLength({ min: 1 }).withMessage('Search term must not be empty'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sort').optional().isIn(['name', 'price', 'created_at']).withMessage('Sort must be name, price, or created_at'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('Order must be asc or desc')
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
    const { 
      category_id, 
      search, 
      page = 1, 
      limit = 20, 
      sort = 'created_at', 
      order = 'desc' 
    } = req.query;

    let sql = `
      SELECT 
        p.*,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1
    `;
    
    const params = [];

    // Add category filter
    if (category_id) {
      sql += ' AND p.category_id = ?';
      params.push(category_id);
    }

    // Add search filter
    if (search) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Add sorting
    const validSortColumns = ['name', 'price', 'created_at'];
    const sortColumn = validSortColumns.includes(sort) ? sort : 'created_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
    sql += ` ORDER BY p.${sortColumn} ${sortOrder}`;

    // Add pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    // Execute main query
    const products = await database.query(sql, params);

    // Get total count for pagination
    let countSql = 'SELECT COUNT(*) as total FROM products p WHERE p.is_active = 1';
    const countParams = [];

    if (category_id) {
      countSql += ' AND p.category_id = ?';
      countParams.push(category_id);
    }

    if (search) {
      countSql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`);
    }

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });

  } catch (error) {
    console.error('Products fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get single product by ID
router.get('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Product ID must be a positive integer')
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

    const { id } = req.params;

    const product = await database.get(`
      SELECT 
        p.*,
        c.name as category_name,
        c.description as category_description
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ? AND p.is_active = 1
    `, [id]);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: { product }
    });

  } catch (error) {
    console.error('Product fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get products by category
router.get('/category/:categoryId', [
  param('categoryId').isInt({ min: 1 }).withMessage('Category ID must be a positive integer')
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

    const { categoryId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Check if category exists
    const category = await database.get(
      'SELECT * FROM categories WHERE id = ? AND is_active = 1',
      [categoryId]
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Get products in category
    const products = await database.query(`
      SELECT 
        p.*,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.category_id = ? AND p.is_active = 1
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `, [categoryId, limitNum, offset]);

    // Get total count
    const countResult = await database.get(
      'SELECT COUNT(*) as total FROM products WHERE category_id = ? AND is_active = 1',
      [categoryId]
    );

    res.json({
      success: true,
      data: {
        category,
        products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: countResult.total,
          pages: Math.ceil(countResult.total / limitNum)
        }
      }
    });

  } catch (error) {
    console.error('Category products fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Search products
router.get('/search/:term', [
  param('term').isLength({ min: 2 }).withMessage('Search term must be at least 2 characters long')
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

    const { term } = req.params;
    const { page = 1, limit = 20, category_id } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let sql = `
      SELECT 
        p.*,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1 
        AND (p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)
    `;
    
    const params = [`%${term}%`, `%${term}%`, `%${term}%`];

    if (category_id) {
      sql += ' AND p.category_id = ?';
      params.push(category_id);
    }

    sql += ' ORDER BY p.name ASC LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const products = await database.query(sql, params);

    // Get total count
    let countSql = `
      SELECT COUNT(*) as total
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1 
        AND (p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)
    `;
    
    const countParams = [`%${term}%`, `%${term}%`, `%${term}%`];

    if (category_id) {
      countSql += ' AND p.category_id = ?';
      countParams.push(category_id);
    }

    const countResult = await database.get(countSql, countParams);

    res.json({
      success: true,
      data: {
        products,
        searchTerm: term,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: countResult.total,
          pages: Math.ceil(countResult.total / limitNum)
        }
      }
    });

  } catch (error) {
    console.error('Product search error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get featured/popular products
router.get('/featured/list', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const limitNum = parseInt(limit);

    // For now, we'll return random products as "featured"
    // In a real app, you might have a featured flag or use sales data
    const products = await database.query(`
      SELECT 
        p.*,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1
      ORDER BY RANDOM()
      LIMIT ?
    `, [limitNum]);

    res.json({
      success: true,
      data: { products }
    });

  } catch (error) {
    console.error('Featured products fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch featured products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;