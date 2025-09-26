# Dermatouch Backend API

A Node.js/Express backend API for the Dermatouch mobile application, built with SQLite database.

## Features

- **Authentication**: JWT-based authentication with registration and login
- **Products**: Product catalog with categories, search, and filtering
- **Shopping Cart**: Add, update, and remove items from cart
- **Orders**: Order management with checkout and order history
- **Security**: Helmet, CORS, rate limiting, and input validation
- **Database**: SQLite with automatic table creation and sample data

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory with the following variables:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRES_IN=24h

   # Frontend URL (for CORS)
   FRONTEND_URL=http://localhost:3000
   ```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on port 3000 by default. You can access the health check at:
- http://localhost:3000/api/health

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/logout` - Logout user

### Products
- `GET /api/products` - Get all products (with filtering and pagination)
- `GET /api/products/:id` - Get single product
- `GET /api/products/categories` - Get all categories
- `GET /api/products/category/:categoryId` - Get products by category
- `GET /api/products/search/:term` - Search products
- `GET /api/products/featured/list` - Get featured products

### Cart (Requires Authentication)
- `GET /api/cart` - Get user's cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update/:cartId` - Update cart item quantity
- `DELETE /api/cart/remove/:cartId` - Remove item from cart
- `DELETE /api/cart/clear` - Clear entire cart
- `GET /api/cart/count` - Get cart item count

### Orders (Requires Authentication)
- `GET /api/orders` - Get user's orders
- `GET /api/orders/:orderId` - Get single order with items
- `POST /api/orders/checkout` - Create new order
- `PUT /api/orders/:orderId/status` - Update order status
- `PUT /api/orders/:orderId/cancel` - Cancel order
- `GET /api/orders/stats/summary` - Get order statistics

## Database

The application uses SQLite database with the following tables:
- `users` - User accounts
- `categories` - Product categories
- `products` - Product catalog
- `cart` - Shopping cart items
- `orders` - Order information
- `order_items` - Order line items

The database file (`database.sqlite`) will be created automatically on first run with sample data.

## Sample Data

The application includes sample data:
- 4 product categories (Skincare, Dermatology, Cosmetics, Supplements)
- 10 sample products with images and descriptions
- Demo user (email: demo@example.com, password: password123)

## Security Features

- JWT authentication with configurable expiration
- Password hashing with bcrypt
- Input validation with express-validator
- Rate limiting (100 requests per 15 minutes)
- CORS protection
- Helmet for security headers
- SQL injection protection with parameterized queries

## Error Handling

- Comprehensive error handling with appropriate HTTP status codes
- Development vs production error responses
- Database connection error handling
- Uncaught exception and unhandled rejection handling

## Development

### Adding Demo User
```bash
node add-demo-user.js
```

### Database Reset
Delete the `database.sqlite` file and restart the server to recreate the database with fresh sample data.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `JWT_SECRET` | JWT signing secret | Required |
| `JWT_EXPIRES_IN` | Token expiration | 24h |
| `FRONTEND_URL` | CORS origin | http://localhost:3000 |

## License

ISC
