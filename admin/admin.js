 

(function () {
    'use strict';

    // DOM References
    const form = document.getElementById('product-form');
    const nameInput = document.getElementById('product-name');
    const priceInput = document.getElementById('product-price');
    const categoryInput = document.getElementById('product-category');
    const stockInput = document.getElementById('product-stock');
    const imageInput = document.getElementById('product-image');
    const tbody = document.getElementById('inventory-body');
    const emptyState = document.getElementById('empty-state');
    const headerStats = document.getElementById('header-stats');
    const formTitleIcon = document.getElementById('form-title-icon');
    const formTitleText = document.getElementById('form-title-text');
    const btnSubmitText = document.getElementById('btn-submit-text');
    const btnCancel = document.getElementById('btn-cancel');

    // Error message spans
    const errorName = document.getElementById('error-name');
    const errorPrice = document.getElementById('error-price');
    const errorCategory = document.getElementById('error-category');
    const errorStock = document.getElementById('error-stock');
    const errorImage = document.getElementById('error-image');

    let editingId = null; // Track which product is being edited

    // ===== Initialization =====
    function init() {
        renderTable();
        renderStats();
        form.addEventListener('submit', handleSubmit);
        btnCancel.addEventListener('click', cancelEdit);

        // Sync when other tabs change
        window.addEventListener('store-updated', () => {
            renderTable();
            renderStats();
        });
    }

    // ===== Validation =====
    function clearErrors() {
        [errorName, errorPrice, errorCategory, errorStock, errorImage].forEach(
            (el) => (el.textContent = '')
        );
        [nameInput, priceInput, categoryInput, stockInput, imageInput].forEach(
            (el) => el.classList.remove('input-error')
        );
    }

    function setError(inputEl, errorEl, message) {
        errorEl.textContent = message;
        inputEl.classList.add('input-error');
    }

    function validateForm() {
        clearErrors();
        let isValid = true;

        const name = nameInput.value.trim();
        const price = parseFloat(priceInput.value);
        const category = categoryInput.value;
        const stock = parseInt(stockInput.value, 10);
        const image = imageInput.value.trim();

        if (!name) {
            setError(nameInput, errorName, 'Product name is required.');
            isValid = false;
        }

        if (isNaN(price) || price < 0) {
            setError(priceInput, errorPrice, 'Price cannot be negative.');
            isValid = false;
        }

        if (!category) {
            setError(categoryInput, errorCategory, 'Please select a category.');
            isValid = false;
        }

        if (isNaN(stock) || stock <= 0) {
            setError(stockInput, errorStock, 'Stock must be at least 1.');
            isValid = false;
        }

        if (!image) {
            setError(imageInput, errorImage, 'Image URL is required.');
            isValid = false;
        } else {
            try {
                new URL(image);
            } catch {
                setError(imageInput, errorImage, 'Please enter a valid URL.');
                isValid = false;
            }
        }

        return isValid;
    }

    // ===== Form Handling =====
    function handleSubmit(e) {
        e.preventDefault();
        if (!validateForm()) return;

        const products = getProducts();

        const productData = {
            name: nameInput.value.trim(),
            price: parseFloat(priceInput.value),
            category: categoryInput.value,
            total_stock: parseInt(stockInput.value, 10),
            image: imageInput.value.trim(),
        };

        if (editingId) {
            // Update existing product
            const index = products.findIndex((p) => p.id === editingId);
            if (index !== -1) {
                products[index] = { ...products[index], ...productData };
                showToast('Product updated successfully!', 'success');
            }
            exitEditMode();
        } else {
            // Add new product
            productData.id = generateId();
            products.push(productData);
            showToast('Product added to inventory!', 'success');
        }

        saveProducts(products);
        renderTable();
        renderStats();
        form.reset();
    }

    // ===== Edit / Delete =====
    function startEdit(id) {
        const products = getProducts();
        const product = products.find((p) => p.id === id);
        if (!product) return;

        editingId = id;
        nameInput.value = product.name;
        priceInput.value = product.price;
        categoryInput.value = product.category;
        stockInput.value = product.total_stock;
        imageInput.value = product.image;

        formTitleIcon.textContent = '✏️';
        formTitleText.textContent = 'Edit Product';
        btnSubmitText.textContent = 'Update Product';
        btnCancel.style.display = 'inline-flex';

        // Scroll to form
        document.getElementById('form-section').scrollIntoView({ behavior: 'smooth' });
        nameInput.focus();
    }

    function cancelEdit() {
        exitEditMode();
        form.reset();
        clearErrors();
    }

    function exitEditMode() {
        editingId = null;
        formTitleIcon.textContent = '➕';
        formTitleText.textContent = 'Add New Product';
        btnSubmitText.textContent = 'Add Product';
        btnCancel.style.display = 'none';
    }

    function deleteProduct(id) {
        if (!confirm('Are you sure you want to delete this product?')) return;

        let products = getProducts();
        products = products.filter((p) => p.id !== id);
        saveProducts(products);
        renderTable();
        renderStats();
        showToast('Product deleted.', 'error');
    }

    // ===== Rendering =====
    function getStockBadge(stock) {
        if (stock === 0) return `<span class="stock-badge stock-out">Out of Stock</span>`;
        if (stock <= 5) return `<span class="stock-badge stock-low">${stock} left</span>`;
        return `<span class="stock-badge stock-ok">${stock} in stock</span>`;
    }

    function renderTable() {
        const products = getProducts();
        tbody.innerHTML = '';

        if (products.length === 0) {
            emptyState.classList.add('visible');
            document.getElementById('inventory-table').style.display = 'none';
            return;
        }

        emptyState.classList.remove('visible');
        document.getElementById('inventory-table').style.display = '';

        products.forEach((product, i) => {
            const tr = document.createElement('tr');
            tr.style.animationDelay = `${i * 0.05}s`;
            tr.innerHTML = `
        <td>
          <img src="${product.image}" alt="${product.name}" class="product-thumb"
               onerror="this.src='https://via.placeholder.com/48x48?text=N/A'" />
        </td>
        <td><strong>${product.name}</strong></td>
        <td>${product.category}</td>
        <td>${formatCurrency(product.price)}</td>
        <td>${getStockBadge(product.total_stock)}</td>
        <td>
          <div class="action-btns">
            <button class="btn btn-primary btn-sm btn-edit" data-id="${product.id}" title="Edit">
              ✏️ Edit
            </button>
            <button class="btn btn-danger btn-sm btn-delete" data-id="${product.id}" title="Delete">
              🗑️ Delete
            </button>
          </div>
        </td>
      `;
            tbody.appendChild(tr);
        });

        // Attach event listeners
        tbody.querySelectorAll('.btn-edit').forEach((btn) => {
            btn.addEventListener('click', () => startEdit(btn.dataset.id));
        });
        tbody.querySelectorAll('.btn-delete').forEach((btn) => {
            btn.addEventListener('click', () => deleteProduct(btn.dataset.id));
        });
    }

    function renderStats() {
        const products = getProducts();
        const totalProducts = products.length;
        const totalStock = products.reduce((sum, p) => sum + p.total_stock, 0);
        const totalValue = products.reduce((sum, p) => sum + p.price * p.total_stock, 0);

        headerStats.innerHTML = `
      <div class="stat-chip">
        <span class="stat-value">${totalProducts}</span>
        <span class="stat-label">Products</span>
      </div>
      <div class="stat-chip">
        <span class="stat-value">${totalStock}</span>
        <span class="stat-label">Total Stock</span>
      </div>
      <div class="stat-chip">
        <span class="stat-value">${formatCurrency(totalValue)}</span>
        <span class="stat-label">Inventory Value</span>
      </div>
    `;
    }

    // ===== Expose globally for inline calls (not needed with event delegation, but safe) =====
    window.adminStartEdit = startEdit;
    window.adminDeleteProduct = deleteProduct;

    // Boot
    init();
})();
