import React, { createContext, useContext, useReducer, useEffect } from 'react';
import ApiService from '../services/api';
import { useAuth } from './AuthContext';

// Cart context
const CartContext = createContext();

// Cart actions
const CART_ACTIONS = {
  FETCH_CART_START: 'FETCH_CART_START',
  FETCH_CART_SUCCESS: 'FETCH_CART_SUCCESS',
  FETCH_CART_FAILURE: 'FETCH_CART_FAILURE',
  ADD_TO_CART_START: 'ADD_TO_CART_START',
  ADD_TO_CART_SUCCESS: 'ADD_TO_CART_SUCCESS',
  ADD_TO_CART_FAILURE: 'ADD_TO_CART_FAILURE',
  UPDATE_CART_ITEM: 'UPDATE_CART_ITEM',
  REMOVE_FROM_CART: 'REMOVE_FROM_CART',
  CLEAR_CART: 'CLEAR_CART',
  SET_CART_COUNT: 'SET_CART_COUNT',
  CLEAR_ERROR: 'CLEAR_ERROR',
};

// Initial state
const initialState = {
  items: [],
  summary: {
    itemCount: 0,
    subtotal: 0,
    tax: 0,
    total: 0,
  },
  cartCount: 0,
  isLoading: false,
  isAddingToCart: false,
  error: null,
};

// Cart reducer
const cartReducer = (state, action) => {
  switch (action.type) {
    case CART_ACTIONS.FETCH_CART_START:
      return {
        ...state,
        isLoading: true,
        error: null,
      };

    case CART_ACTIONS.FETCH_CART_SUCCESS:
      return {
        ...state,
        isLoading: false,
        items: action.payload.items,
        summary: action.payload.summary,
        cartCount: action.payload.summary.itemCount,
        error: null,
      };

    case CART_ACTIONS.FETCH_CART_FAILURE:
      return {
        ...state,
        isLoading: false,
        error: action.payload,
      };

    case CART_ACTIONS.ADD_TO_CART_START:
      return {
        ...state,
        isAddingToCart: true,
        error: null,
      };

    case CART_ACTIONS.ADD_TO_CART_SUCCESS:
      return {
        ...state,
        isAddingToCart: false,
        cartCount: state.cartCount + 1,
        error: null,
      };

    case CART_ACTIONS.ADD_TO_CART_FAILURE:
      return {
        ...state,
        isAddingToCart: false,
        error: action.payload,
      };

    case CART_ACTIONS.UPDATE_CART_ITEM:
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.payload.cartId
            ? { ...item, quantity: action.payload.quantity, item_total: item.product_price * action.payload.quantity }
            : item
        ),
      };

    case CART_ACTIONS.REMOVE_FROM_CART:
      return {
        ...state,
        items: state.items.filter(item => item.id !== action.payload.cartId),
        cartCount: Math.max(0, state.cartCount - 1),
      };

    case CART_ACTIONS.CLEAR_CART:
      return {
        ...state,
        items: [],
        summary: {
          itemCount: 0,
          subtotal: 0,
          tax: 0,
          total: 0,
        },
        cartCount: 0,
      };

    case CART_ACTIONS.SET_CART_COUNT:
      return {
        ...state,
        cartCount: action.payload,
      };

    case CART_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };

    default:
      return state;
  }
};

// Cart provider component
export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const { isAuthenticated } = useAuth();

  // Fetch cart when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
      fetchCartCount();
    } else {
      // Clear cart state when user logs out
      dispatch({ type: CART_ACTIONS.CLEAR_CART });
    }
  }, [isAuthenticated]);

  // Fetch cart items
  const fetchCart = async () => {
    if (!isAuthenticated) return;

    dispatch({ type: CART_ACTIONS.FETCH_CART_START });

    try {
      const response = await ApiService.getCart();
      
      if (response.success) {
        dispatch({
          type: CART_ACTIONS.FETCH_CART_SUCCESS,
          payload: response.data,
        });
      } else {
        throw new Error(response.message || 'Failed to fetch cart');
      }
    } catch (error) {
      dispatch({
        type: CART_ACTIONS.FETCH_CART_FAILURE,
        payload: error.message || 'Failed to fetch cart',
      });
    }
  };

  // Add item to cart
  const addToCart = async (productId, quantity = 1) => {
    if (!isAuthenticated) {
      return { success: false, error: 'Please login to add items to cart' };
    }

    dispatch({ type: CART_ACTIONS.ADD_TO_CART_START });

    try {
      const response = await ApiService.addToCart(productId, quantity);
      
      if (response.success) {
        dispatch({ type: CART_ACTIONS.ADD_TO_CART_SUCCESS });
        // Refresh cart to get updated data
        await fetchCart();
        return { success: true, message: response.message };
      } else {
        throw new Error(response.message || 'Failed to add item to cart');
      }
    } catch (error) {
      const errorMessage = error.message || 'Failed to add item to cart';
      dispatch({
        type: CART_ACTIONS.ADD_TO_CART_FAILURE,
        payload: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  };

  // Update cart item quantity
  const updateCartItem = async (cartId, quantity) => {
    try {
      const response = await ApiService.updateCartItem(cartId, quantity);
      
      if (response.success) {
        dispatch({
          type: CART_ACTIONS.UPDATE_CART_ITEM,
          payload: { cartId, quantity },
        });
        // Refresh cart to get updated totals
        await fetchCart();
        return { success: true };
      } else {
        throw new Error(response.message || 'Failed to update cart item');
      }
    } catch (error) {
      return { success: false, error: error.message || 'Failed to update cart item' };
    }
  };

  // Remove item from cart
  const removeFromCart = async (cartId) => {
    try {
      const response = await ApiService.removeFromCart(cartId);
      
      if (response.success) {
        dispatch({
          type: CART_ACTIONS.REMOVE_FROM_CART,
          payload: { cartId },
        });
        // Refresh cart to get updated totals
        await fetchCart();
        return { success: true };
      } else {
        throw new Error(response.message || 'Failed to remove item from cart');
      }
    } catch (error) {
      return { success: false, error: error.message || 'Failed to remove item from cart' };
    }
  };

  // Clear entire cart
  const clearCart = async () => {
    try {
      const response = await ApiService.clearCart();
      
      if (response.success) {
        dispatch({ type: CART_ACTIONS.CLEAR_CART });
        return { success: true };
      } else {
        throw new Error(response.message || 'Failed to clear cart');
      }
    } catch (error) {
      return { success: false, error: error.message || 'Failed to clear cart' };
    }
  };

  // Fetch cart count
  const fetchCartCount = async () => {
    if (!isAuthenticated) return;

    try {
      const response = await ApiService.getCartCount();
      
      if (response.success) {
        dispatch({
          type: CART_ACTIONS.SET_CART_COUNT,
          payload: response.data.count,
        });
      }
    } catch (error) {
      console.error('Failed to fetch cart count:', error);
    }
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: CART_ACTIONS.CLEAR_ERROR });
  };

  const value = {
    ...state,
    fetchCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    fetchCartCount,
    clearError,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

// Custom hook to use cart context
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;