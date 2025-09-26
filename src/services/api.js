import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Pick correct host per platform (Android emulator cannot use localhost)
const API_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const BASE_URL = `http://${API_HOST}:3000/api`;

class ApiService {
  constructor() {
    this.baseURL = BASE_URL;
  }

  async getAuthToken() {
    try {
      return await AsyncStorage.getItem('auth_token');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  async setAuthToken(token) {
    try {
      await AsyncStorage.setItem('auth_token', token);
    } catch (error) {
      console.error('Error setting auth token:', error);
    }
  }

  async removeAuthToken() {
    try {
      await AsyncStorage.removeItem('auth_token');
    } catch (error) {
      console.error('Error removing auth token:', error);
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const token = await this.getAuthToken();

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Auth endpoints
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: userData,
    });
  }

  async login(credentials) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: credentials,
    });

    if (response.success && response.data.token) {
      await this.setAuthToken(response.data.token);
    }

    return response;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      await this.removeAuthToken();
    }
  }

  async getProfile() {
    return this.request('/auth/profile');
  }

  async updateProfile(userData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: userData,
    });
  }

  // Product endpoints
  async getProducts(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/products${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint);
  }

  async getProduct(productId) {
    return this.request(`/products/${productId}`);
  }

  async getCategories() {
    return this.request('/products/categories');
  }

  async getProductsByCategory(categoryId, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/products/category/${categoryId}${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint);
  }

  async searchProducts(searchTerm, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/products/search/${encodeURIComponent(searchTerm)}${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint);
  }

  async getFeaturedProducts(limit = 10) {
    return this.request(`/products/featured/list?limit=${limit}`);
  }

  // Cart endpoints
  async getCart() {
    return this.request('/cart');
  }

  async addToCart(productId, quantity = 1) {
    return this.request('/cart/add', {
      method: 'POST',
      body: { product_id: productId, quantity },
    });
  }

  async updateCartItem(cartId, quantity) {
    return this.request(`/cart/update/${cartId}`, {
      method: 'PUT',
      body: { quantity },
    });
  }

  async removeFromCart(cartId) {
    return this.request(`/cart/remove/${cartId}`, { method: 'DELETE' });
  }

  async clearCart() {
    return this.request('/cart/clear', { method: 'DELETE' });
  }

  async getCartCount() {
    return this.request('/cart/count');
  }

  // Order endpoints
  async getOrders(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/orders${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint);
  }

  async getOrder(orderId) {
    return this.request(`/orders/${orderId}`);
  }

  async checkout(orderData) {
    return this.request('/orders/checkout', {
      method: 'POST',
      body: orderData,
    });
  }

  async cancelOrder(orderId) {
    return this.request(`/orders/${orderId}/cancel`, { method: 'PUT' });
  }

  async getOrderStats() {
    return this.request('/orders/stats/summary');
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export default new ApiService();