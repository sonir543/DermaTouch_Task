const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const dbPath = path.join(__dirname, '..', 'database.sqlite');
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error connecting to SQLite database:', err);
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          // Enable foreign key constraints
          this.db.run('PRAGMA foreign_keys = ON', (err) => {
            if (err) {
              console.warn('Warning: Could not enable foreign key constraints:', err.message);
            }
          });
          resolve();
        }
      });
    });
  }

  createTables() {
    return new Promise((resolve, reject) => {
      const createTablesSQL = `
        -- Users table
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          full_name VARCHAR(255) NOT NULL,
          phone VARCHAR(20),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- Categories table
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          image_url TEXT,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- Products table
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          price DECIMAL(10,2) NOT NULL,
          image_url TEXT,
          category_id INTEGER,
          stock_quantity INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES categories(id)
        );

        -- Cart table
        CREATE TABLE IF NOT EXISTS cart (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
          UNIQUE(user_id, product_id)
        );

        -- Orders table
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          total_amount DECIMAL(10,2) NOT NULL,
          status VARCHAR(50) DEFAULT 'pending',
          shipping_address TEXT,
          payment_method VARCHAR(50),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        );

        -- Order items table
        CREATE TABLE IF NOT EXISTS order_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL,
          price DECIMAL(10,2) NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products(id)
        );
      `;

      this.db.exec(createTablesSQL, (err) => {
        if (err) {
          console.error('Error creating tables:', err);
          reject(err);
        } else {
          console.log('Database tables created successfully');
          resolve();
        }
      });
    });
  }

  async seedData() {
    return new Promise((resolve, reject) => {
      // Check if data already exists
      this.db.get("SELECT COUNT(*) as count FROM categories", (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (row.count > 0) {
          console.log('Database already has data, skipping seed');
          // Still create demo user if it doesn't exist
          this.createDemoUser().then(() => resolve()).catch(reject);
          return;
        }

        // Insert sample categories
        const categories = [
          { name: 'Skincare', description: 'Skincare products for healthy skin', image_url: 'https://via.placeholder.com/300x200?text=Skincare' },
          { name: 'Dermatology', description: 'Professional dermatology treatments', image_url: 'https://via.placeholder.com/300x200?text=Dermatology' },
          { name: 'Cosmetics', description: 'Beauty and cosmetic products', image_url: 'https://via.placeholder.com/300x200?text=Cosmetics' },
          { name: 'Supplements', description: 'Health and beauty supplements', image_url: 'https://via.placeholder.com/300x200?text=Supplements' }
        ];

        const insertCategoryStmt = this.db.prepare("INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)");
        
        categories.forEach(category => {
          insertCategoryStmt.run(category.name, category.description, category.image_url);
        });
        
        insertCategoryStmt.finalize();

        // Insert sample products
        const products = [
          { name: 'Vitamin C Serum', description: 'Brightening vitamin C serum for radiant skin', price: 29.99, image_url: 'https://freeimage.host/i/K0zVlrQ', category_id: 1, stock_quantity: 50 },
          { name: 'Hyaluronic Acid Moisturizer', description: 'Deep hydrating moisturizer with hyaluronic acid', price: 34.99, image_url: 'https://via.placeholder.com/300x300?text=Moisturizer', category_id: 1, stock_quantity: 30 },
          { name: 'Retinol Night Cream', description: 'Anti-aging night cream with retinol', price: 49.99, image_url: 'https://via.placeholder.com/300x300?text=Retinol+Cream', category_id: 1, stock_quantity: 25 },
          { name: 'Acne Treatment Gel', description: 'Professional acne treatment gel', price: 24.99, image_url: 'https://via.placeholder.com/300x300?text=Acne+Treatment', category_id: 2, stock_quantity: 40 },
          { name: 'Derma Roller', description: 'Professional derma roller for skin treatment', price: 39.99, image_url: 'https://via.placeholder.com/300x300?text=Derma+Roller', category_id: 2, stock_quantity: 15 },
          { name: 'Foundation SPF 30', description: 'Long-lasting foundation with sun protection', price: 27.99, image_url: 'https://via.placeholder.com/300x300?text=Foundation', category_id: 3, stock_quantity: 35 },
          { name: 'Lipstick Set', description: 'Set of 5 vibrant lipstick colors', price: 45.99, image_url: 'https://via.placeholder.com/300x300?text=Lipstick+Set', category_id: 3, stock_quantity: 20 },
          { name: 'Collagen Supplements', description: 'Premium collagen supplements for skin health', price: 54.99, image_url: 'https://via.placeholder.com/300x300?text=Collagen', category_id: 4, stock_quantity: 60 },
          { name: 'Biotin Vitamins', description: 'Biotin vitamins for hair and nail health', price: 19.99, image_url: 'https://via.placeholder.com/300x300?text=Biotin', category_id: 4, stock_quantity: 75 },
          { name: 'Sunscreen SPF 50', description: 'Broad spectrum sunscreen for daily protection', price: 22.99, image_url: 'https://via.placeholder.com/300x300?text=Sunscreen', category_id: 1, stock_quantity: 45 }
        ];

        const insertProductStmt = this.db.prepare("INSERT INTO products (name, description, price, image_url, category_id, stock_quantity) VALUES (?, ?, ?, ?, ?, ?)");
        
        products.forEach(product => {
          insertProductStmt.run(product.name, product.description, product.price, product.image_url, product.category_id, product.stock_quantity);
        });
        
        insertProductStmt.finalize((err) => {
          if (err) {
            reject(err);
          } else {
            console.log('Sample data inserted successfully');
            // Create demo user after seeding data
            this.createDemoUser().then(() => resolve()).catch(reject);
          }
        });
      });
    });
  }

  async createDemoUser() {
    return new Promise((resolve, reject) => {
      const bcrypt = require('bcryptjs');
      
      // Check if demo user already exists
      this.db.get("SELECT id FROM users WHERE email = ?", ['demo@example.com'], async (err, existingUser) => {
        if (err) {
          reject(err);
          return;
        }

        if (existingUser) {
          console.log('Demo user already exists');
          resolve();
          return;
        }

        try {
          // Hash password
          const hashedPassword = await bcrypt.hash('password123', 12);

          // Create demo user
          this.db.run(
            'INSERT INTO users (email, password, full_name, phone) VALUES (?, ?, ?, ?)',
            ['demo@example.com', hashedPassword, 'Demo User', '555-0123'],
            function(err) {
              if (err) {
                reject(err);
              } else {
                console.log('Demo user created successfully with ID:', this.lastID);
                console.log('Email: demo@example.com');
                console.log('Password: password123');
                resolve();
              }
            }
          );
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          console.log('Database connection closed');
          resolve();
        }
      });
    });
  }
}

// Create singleton instance
const database = new Database();

const initializeDatabase = async () => {
  try {
    await database.connect();
    await database.createTables();
    await database.seedData();
    return database;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
};

module.exports = {
  database,
  initializeDatabase
};