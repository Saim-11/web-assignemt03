 

(function () {
    'use strict';

    // DOM References
    const productsGrid = document.getElementById('products-grid');
    const storeEmpty = document.getElementById('store-empty');
    const noResults = document.getElementById('no-results');
    const searchInput = document.getElementById('search-input');
    const categoryFilter = document.getElementById('category-filter');
    const cartToggleBtn = document.getElementById('cart-toggle-btn');
    const cartBadge = document.getElementById('cart-badge');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartCloseBtn = document.getElementById('cart-close-btn');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartEmptyState = document.getElementById('cart-empty');
    const cartFooter = document.getElementById('cart-footer');
    const cartTotalAmount = document.getElementById('cart-total-amount');
    const checkoutBtn = document.getElementById('checkout-btn');
    const clearCartBtn = document.getElementById('clear-cart-btn');

    // ===== Initialization =====
    function init() {
        populateCategoryFilter();
        renderProducts();
        renderCart();

        // Event listeners
        searchInput.addEventListener('input', renderProducts);
        categoryFilter.addEventListener('change', renderProducts);
        cartToggleBtn.addEventListener('click', openCart);
        cartCloseBtn.addEventListener('click', closeCart);
        cartOverlay.addEventListener('click', closeCart);
        checkoutBtn.addEventListener('click', handleCheckout);
        clearCartBtn.addEventListener('click', handleClearCart);

        // Sync when other tabs change
        window.addEventListener('store-updated', () => {
            const currentVal = categoryFilter.value;
            categoryFilter.innerHTML = '<option value="">All Categories</option>';
            populateCategoryFilter();
            categoryFilter.value = currentVal;
            
            renderProducts();
            renderCart();
        });
    }

    // ===== Category Filter Population =====
    function populateCategoryFilter() {
        const products = getProducts();
        const categories = [...new Set(products.map((p) => p.category))];
        categories.forEach((cat) => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            categoryFilter.appendChild(option);
        });
    }

    // ===== Product Rendering =====
    function getStockInfo(stock) {
        if (stock === 0) return { class: 'out-of-stock', text: 'Out of Stock' };
        if (stock <= 5) return { class: 'low-stock', text: `${stock} left` };
        return { class: 'in-stock', text: `${stock} in stock` };
    }

    function renderProducts() {
        const products = getProducts();
        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedCategory = categoryFilter.value;

        // Filter
        let filtered = products;
        if (searchTerm) {
            filtered = filtered.filter(
                (p) =>
                    p.name.toLowerCase().includes(searchTerm) ||
                    p.category.toLowerCase().includes(searchTerm)
            );
        }
        if (selectedCategory) {
            filtered = filtered.filter((p) => p.category === selectedCategory);
        }

        productsGrid.innerHTML = '';

        // Show appropriate empty state
        if (products.length === 0) {
            storeEmpty.style.display = 'block';
            noResults.style.display = 'none';
            productsGrid.style.display = 'none';
            return;
        }

        storeEmpty.style.display = 'none';

        if (filtered.length === 0) {
            noResults.style.display = 'block';
            productsGrid.style.display = 'none';
            return;
        }

        noResults.style.display = 'none';
        productsGrid.style.display = 'grid';

        filtered.forEach((product, i) => {
            const stockInfo = getStockInfo(product.total_stock);
            const isOutOfStock = product.total_stock === 0;

            const card = document.createElement('div');
            card.className = 'product-card';
            card.style.animationDelay = `${i * 0.08}s`;
                        card.innerHTML = `
                <div class="card-image-wrapper">
                    <img src="${product.image}" alt="${product.name}"
                             onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'" />
                    <span class="card-category-tag">${product.category}</span>
                    <span class="card-stock-indicator ${stockInfo.class}">${stockInfo.text}</span>
                </div>
                <div class="card-body">
                    <h3 class="card-name">${product.name}</h3>
                    <div class="card-price">Price (PKR): ${formatCurrency(product.price)}</div>
                    <div class="card-footer">
                        <button class="btn ${isOutOfStock ? 'btn-outline' : 'btn-primary'} add-to-cart-btn"
                                        data-id="${product.id}"
                                        ${isOutOfStock ? 'disabled' : ''}>
                            ${isOutOfStock ? '❌ Out of Stock' : '🛒 Add to Cart'}
                        </button>
                    </div>
                </div>
            `;

            productsGrid.appendChild(card);
        });

        // Attach add-to-cart listeners
        productsGrid.querySelectorAll('.add-to-cart-btn:not([disabled])').forEach((btn) => {
            btn.addEventListener('click', () => addToCart(btn.dataset.id));
        });
    }

    // ===== Cart Logic =====
    function addToCart(productId) {
        const products = getProducts();
        const product = products.find((p) => p.id === productId);
        if (!product || product.total_stock <= 0) return;

        // Decrement stock in localStorage
        product.total_stock -= 1;
        saveProducts(products);

        // Add to cart
        const cart = getCart();
        const existing = cart.find((item) => item.id === productId);
        if (existing) {
            existing.qty += 1;
        } else {
            cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                qty: 1,
            });
        }
        saveCart(cart);

        // Re-render
        renderProducts();
        renderCart();
        bumpBadge();
        showToast(`${product.name} added to cart!`, 'success');
    }

    function removeFromCart(productId, qtyToReturn) {
        let cart = getCart();
        const cartItem = cart.find((item) => item.id === productId);
        if (!cartItem) return;

        // Return stock
        const products = getProducts();
        const product = products.find((p) => p.id === productId);
        if (product) {
            product.total_stock += qtyToReturn;
            saveProducts(products);
        }

        cart = cart.filter((item) => item.id !== productId);
        saveCart(cart);

        renderProducts();
        renderCart();
        showToast('Item removed from cart.', 'info');
    }

    function updateCartQty(productId, delta) {
        const cart = getCart();
        const cartItem = cart.find((item) => item.id === productId);
        if (!cartItem) return;

        const products = getProducts();
        const product = products.find((p) => p.id === productId);

        if (delta > 0) {
            // Adding more — check stock
            if (!product || product.total_stock <= 0) {
                showToast('No more stock available!', 'error');
                return;
            }
            product.total_stock -= 1;
            cartItem.qty += 1;
        } else {
            // Removing — return stock
            cartItem.qty -= 1;
            if (product) product.total_stock += 1;

            if (cartItem.qty <= 0) {
                const index = cart.indexOf(cartItem);
                cart.splice(index, 1);
            }
        }

        saveProducts(products);
        saveCart(cart);
        renderProducts();
        renderCart();
    }

    function handleCheckout() {
        const cart = getCart();
        if (cart.length === 0) {
            showToast('Your cart is empty!', 'error');
            return;
        }

        const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        // Clear cart (stock already decremented)
        saveCart([]);

        renderProducts();
        renderCart();
        closeCart();

        showToast(`Order placed! Total: ${formatCurrency(total)}. Thank you! 🎉`, 'success');
    }

    function handleClearCart() {
        const cart = getCart();
        if (cart.length === 0) return;

        // Return all stock
        const products = getProducts();
        cart.forEach((cartItem) => {
            const product = products.find((p) => p.id === cartItem.id);
            if (product) {
                product.total_stock += cartItem.qty;
            }
        });

        saveProducts(products);
        saveCart([]);

        renderProducts();
        renderCart();
        showToast('Cart cleared. Stock restored.', 'info');
    }

    // ===== Cart Rendering =====
    function renderCart() {
        const cart = getCart();

        // Badge
        const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
        cartBadge.textContent = totalItems;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '';
            cartEmptyState.classList.add('visible');
            cartFooter.style.display = 'none';
            return;
        }

        cartEmptyState.classList.remove('visible');
        cartFooter.style.display = 'flex';

        cartItemsContainer.innerHTML = cart
            .map(
                (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" class="cart-item-image"
             onerror="this.src='https://via.placeholder.com/50x50?text=N/A'" />
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${formatCurrency(item.price)} × ${item.qty}</div>
        </div>
        <div class="cart-item-qty">
          <button class="qty-btn qty-minus" data-id="${item.id}">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
        </div>
        <button class="cart-item-remove" data-id="${item.id}" data-qty="${item.qty}">🗑️</button>
      </div>
    `
            )
            .join('');

        // Total
        const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
        cartTotalAmount.textContent = formatCurrency(total);

        // Event listeners
        cartItemsContainer.querySelectorAll('.qty-minus').forEach((btn) => {
            btn.addEventListener('click', () => updateCartQty(btn.dataset.id, -1));
        });
        cartItemsContainer.querySelectorAll('.qty-plus').forEach((btn) => {
            btn.addEventListener('click', () => updateCartQty(btn.dataset.id, 1));
        });
        cartItemsContainer.querySelectorAll('.cart-item-remove').forEach((btn) => {
            btn.addEventListener('click', () =>
                removeFromCart(btn.dataset.id, parseInt(btn.dataset.qty, 10))
            );
        });
    }

    // ===== Cart Sidebar Open / Close =====
    function openCart() {
        cartSidebar.classList.add('open');
        cartOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeCart() {
        cartSidebar.classList.remove('open');
        cartOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    function bumpBadge() {
        cartBadge.classList.remove('bump');
        void cartBadge.offsetWidth; // trigger reflow
        cartBadge.classList.add('bump');
    }

    // Boot
    init();
})();
