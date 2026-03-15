 

const PRODUCTS_KEY = 'products';
const CART_KEY = 'cart';

/**
 * Get all products from localStorage
 * @returns {Array} Array of product objects
 */
function getProducts() {
  const data = localStorage.getItem(PRODUCTS_KEY);
  return data ? JSON.parse(data) : [];
}

/**
 * Save products array to localStorage
 * @param {Array} products - Array of product objects
 */
function saveProducts(products) {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

/**
 * Get cart items from localStorage
 * @returns {Array} Array of cart item objects
 */
function getCart() {
  const data = localStorage.getItem(CART_KEY);
  return data ? JSON.parse(data) : [];
}

/**
 * Save cart array to localStorage
 * @param {Array} cart - Array of cart item objects
 */
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

/**
 * Generate a unique ID
 * @returns {string} Unique identifier
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

/**
 * Format a number as currency (PKR)
 * @param {number} amount
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0
  }).format(amount);
}

/**
 * Show a toast notification
 * @param {string} message - Toast message
 * @param {string} type - 'success' | 'error' | 'info'
 */
function showToast(message, type = 'success') {
  // Remove existing toasts
  const existing = document.querySelectorAll('.toast-notification');
  existing.forEach(t => t.remove());

  const toast = document.createElement('div');
  toast.className = `toast-notification toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
    <span class="toast-message">${message}</span>
  `;

  // Toast styles
  Object.assign(toast.style, {
    position: 'fixed',
    top: '24px',
    right: '24px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 22px',
    borderRadius: '12px',
    fontSize: '0.9rem',
    fontWeight: '500',
    color: '#fff',
    zIndex: '10000',
    animation: 'fadeInUp 0.4s ease',
    backdropFilter: 'blur(10px)',
    boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
    border: '1px solid rgba(255,255,255,0.1)',
  });

  if (type === 'success') {
    toast.style.background = 'linear-gradient(135deg, rgba(0,184,148,0.9), rgba(0,210,160,0.9))';
  } else if (type === 'error') {
    toast.style.background = 'linear-gradient(135deg, rgba(225,112,85,0.9), rgba(232,138,118,0.9))';
  } else {
    toast.style.background = 'linear-gradient(135deg, rgba(108,92,231,0.9), rgba(124,108,240,0.9))';
  }

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'fadeIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

/* ===== Storage Event Sync (Cross-Tab) ===== */
window.addEventListener('storage', (e) => {
  if (e.key === PRODUCTS_KEY || e.key === CART_KEY) {
    window.dispatchEvent(new CustomEvent('store-updated'));
  }
});
