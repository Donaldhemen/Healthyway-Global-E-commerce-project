// Healthy Way Global - Responsive Web Application Storefront Logic
(function() {
  'use strict';

  // API Base
  const API_BASE = '/api/v1';

  // Storage Keys
  const SESSION_KEY = 'hwg_session_token';
  const TOKEN_KEY = 'hwg_auth_token';
  const USER_KEY = 'hwg_user_data';
  const RECENT_KEY = 'hwg_recently_viewed';
  const WISHLIST_KEY = 'hwg_local_wishlist';

  // State
  let sessionToken = localStorage.getItem(SESSION_KEY);
  if (!sessionToken) {
    sessionToken = 'sess-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now();
    localStorage.setItem(SESSION_KEY, sessionToken);
  }

  let authToken = localStorage.getItem(TOKEN_KEY) || null;
  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch(e) { currentUser = null; }

  let categories = [];
  let brands = [];
  let allProducts = [];
  let cartData = { total_items: 0, subtotal_ngn: 0, items: [] };
  let comparisonIds = new Set();
  let localWishlist = new Set(JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]'));
  
  let currentFilters = {
    category: '',
    brand: '',
    maxPrice: 800000,
    search: '',
    inStockOnly: false,
    sort: 'newest'
  };

  let activeCheckout = {
    subtotal: 0,
    shippingFee: 0,
    discount: 0,
    promoCode: '',
    carrier: 'GIG Logistics Express',
    shippingOptions: []
  };

  let pendingPayment = null;
  let lastConfirmedWaybill = '';

  // Utility: Format NGN Currency
  function formatNaira(amount) {
    const num = Number(amount) || 0;
    return '₦' + num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Toast Notifications
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const colors = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-rose-600 text-white',
      info: 'bg-slate-900 text-white'
    };
    const icons = {
      success: '✓',
      error: '✕',
      info: 'ℹ'
    };

    toast.className = `${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 pointer-events-auto transition-all transform translate-y-2 opacity-0 z-50`;
    toast.innerHTML = `<span class="text-sm font-bold">${icons[type] || 'ℹ'}</span> <span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Universal API Fetcher
  async function apiFetch(endpoint, options = {}) {
    const headers = options.headers || {};
    headers['X-Session-Token'] = sessionToken;
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }
    if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    options.headers = headers;

    try {
      const res = await fetch(API_BASE + endpoint, options);
      if (!res.ok) {
        let errDetail = 'An error occurred';
        try {
          const errData = await res.json();
          errDetail = errData.detail || errData.message || JSON.stringify(errData);
        } catch(e) {}
        throw new Error(errDetail);
      }
      return await res.json();
    } catch(err) {
      console.error(`API Error on ${endpoint}:`, err);
      throw err;
    }
  }

  // Initialize Platform Data
  async function init() {
    updateAuthHeaderUI();
    updateWishlistBadge();
    try {
      const [cats, brs, prods, cart] = await Promise.all([
        apiFetch('/categories'),
        apiFetch('/brands'),
        apiFetch('/products'),
        apiFetch('/cart')
      ]);

      categories = cats;
      brands = brs;
      allProducts = prods;
      cartData = cart;

      renderCategoryChips();
      renderBrandFilters();
      renderProducts();
      renderRecentlyViewed();
      updateCartUI();

      setupCheckoutGeography();
    } catch(err) {
      showToast('Could not load catalog: ' + err.message, 'error');
    }
  }

  // Auth Header UI
  function updateAuthHeaderUI() {
    const label = document.getElementById('userNameLabel');
    const avatar = document.getElementById('userAvatar');

    if (currentUser) {
      label.textContent = currentUser.first_name || 'My Account';
      avatar.textContent = (currentUser.first_name ? currentUser.first_name[0] : 'U').toUpperCase();
      avatar.className = 'w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-black shadow-sm';
      if (currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN') {
        label.textContent += ' (Staff)';
      }
    } else {
      label.textContent = 'Sign In';
      avatar.textContent = '👤';
      avatar.className = 'w-7 h-7 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold';
    }
  }

  function handleAuthBtnClick() {
    if (currentUser) {
      openAccountModal();
    } else {
      openAuthModal();
    }
  }

  // Category Chips
  function renderCategoryChips() {
    const container = document.getElementById('categoryChipsContainer');
    if (!container) return;

    let html = `
      <button onclick="window.filterByCategory('')" class="px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${!currentFilters.category ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
        All Equipment (${allProducts.length})
      </button>
    `;

    categories.forEach(c => {
      const isSelected = currentFilters.category === c.slug;
      html += `
        <button onclick="window.filterByCategory('${c.slug}')" class="px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${isSelected ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
          ${c.name}
        </button>
      `;
    });

    container.innerHTML = html;
  }

  // Brand Filters
  function renderBrandFilters() {
    const container = document.getElementById('brandFilterList');
    if (!container) return;

    let html = `
      <label class="flex items-center gap-2 cursor-pointer">
        <input type="radio" name="brandFilter" value="" ${!currentFilters.brand ? 'checked' : ''} onchange="window.handleBrandChange('')" class="accent-brand-600">
        <span>All Brands</span>
      </label>
    `;

    brands.forEach(b => {
      html += `
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="brandFilter" value="${b.slug}" ${currentFilters.brand === b.slug ? 'checked' : ''} onchange="window.handleBrandChange('${b.slug}')" class="accent-brand-600">
          <span>${b.name} (${b.origin_country})</span>
        </label>
      `;
    });

    container.innerHTML = html;
  }

  // Filter & Render Products
  async function refreshProductList() {
    let url = '/products?';
    const params = [];
    if (currentFilters.category) params.push('category=' + encodeURIComponent(currentFilters.category));
    if (currentFilters.brand) params.push('brand=' + encodeURIComponent(currentFilters.brand));
    if (currentFilters.search) params.push('q=' + encodeURIComponent(currentFilters.search));
    if (currentFilters.maxPrice) params.push('max_price=' + currentFilters.maxPrice);
    if (currentFilters.sort) params.push('sort=' + currentFilters.sort);

    url += params.join('&');

    try {
      const prods = await apiFetch(url);
      allProducts = prods;
      renderProducts();
    } catch(err) {
      console.error(err);
    }
  }

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    const countLabel = document.getElementById('productCountLabel');
    const emptyState = document.getElementById('emptyCatalogState');
    if (!grid) return;

    let list = [...allProducts];

    if (currentFilters.inStockOnly) {
      list = list.filter(p => p.in_stock);
    }

    countLabel.textContent = list.length;

    if (list.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');

    let html = '';
    list.forEach(p => {
      const isCompared = comparisonIds.has(p.id);
      const isWishlisted = localWishlist.has(p.id);
      const primaryImg = p.primary_image || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80';
      const priceText = p.price_min === p.price_max ? formatNaira(p.price_min) : `${formatNaira(p.price_min)} - ${formatNaira(p.price_max)}`;
      const isHeavy = (p.category_name && p.category_name.toLowerCase().includes('cardio')) || (p.name && p.name.toLowerCase().includes('treadmill'));

      html += `
        <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden card-hover-effect flex flex-col group">
          
          <!-- Image Container -->
          <div class="relative aspect-square bg-slate-100 overflow-hidden cursor-pointer" onclick="window.openPdpModal('${p.slug}')">
            <img 
              src="${primaryImg}" 
              alt="${p.name}" 
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            >
            <div class="absolute top-3 left-3 flex flex-col gap-1 items-start">
              ${p.is_featured ? '<span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] uppercase shadow-sm">Featured</span>' : ''}
              <span class="px-2.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur text-white text-[10px] font-semibold">
                🛡️ ${p.warranty_months}M Warranty
              </span>
              ${isHeavy ? '<span class="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[9px] font-bold">🛠️ Free Tech Assembly (Lagos/Abuja)</span>' : ''}
            </div>

            <!-- Top Right Action Controls -->
            <div class="absolute top-3 right-3 flex flex-col gap-1.5">
              <button 
                onclick="event.stopPropagation(); window.toggleWishlist('${p.id}')" 
                class="p-2 rounded-full ${isWishlisted ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-600 hover:text-rose-600'} backdrop-blur shadow-sm transition-all"
                title="${isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}"
              >
                ❤️
              </button>
              <button 
                onclick="event.stopPropagation(); window.toggleCompare('${p.id}')" 
                class="p-2 rounded-full ${isCompared ? 'bg-brand-600 text-white' : 'bg-white/90 text-slate-600 hover:text-brand-600'} backdrop-blur shadow-sm transition-all"
                title="${isCompared ? 'Remove from comparison' : 'Compare specifications'}"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
              </button>
            </div>
          </div>

          <!-- Body -->
          <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
                <span>${p.brand_name}</span>
                <span class="${p.in_stock ? 'text-emerald-600 font-bold' : 'text-rose-500 font-bold'}">
                  ${p.in_stock ? '● In Stock' : '✕ Out of Stock'}
                </span>
              </div>

              <h4 class="font-bold text-slate-900 text-sm leading-snug line-clamp-2 hover:text-brand-600 cursor-pointer transition-colors" onclick="window.openPdpModal('${p.slug}')">
                ${p.name}
              </h4>

              <div class="flex items-center gap-1.5 text-xs text-amber-500">
                <span>★</span>
                <span class="font-bold text-slate-800">${p.rating_average || 5.0}</span>
                <span class="text-slate-400 text-[11px]">(${p.review_count || 12})</span>
              </div>
            </div>

            <!-- Price & Add -->
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span class="text-[10px] text-slate-400 block font-medium">Price (NGN)</span>
                <span class="font-extrabold text-slate-900 text-sm naira-sign">${priceText}</span>
              </div>

              <button 
                onclick="window.quickAddProduct('${p.slug}')" 
                class="px-3.5 py-2 bg-brand-50 hover:bg-brand-600 text-brand-700 hover:text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
              >
                <span>Add</span>
                <span class="text-sm font-black">+</span>
              </button>
            </div>

          </div>

        </div>
      `;
    });

    grid.innerHTML = html;
  }

  // Wishlist Handling (FR-CUST-03)
  async function toggleWishlist(productId) {
    if (localWishlist.has(productId)) {
      localWishlist.delete(productId);
      showToast('Removed from saved items', 'info');
    } else {
      localWishlist.add(productId);
      showToast('Saved to your wishlist! ❤️', 'success');
    }

    localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(localWishlist)));
    updateWishlistBadge();
    renderProducts();

    if (authToken) {
      try {
        await apiFetch(`/auth/wishlist/${productId}`, { method: 'POST' });
      } catch(e) {}
    }
  }

  function updateWishlistBadge() {
    const badge = document.getElementById('wishlistCountBadge');
    if (badge) badge.textContent = localWishlist.size;
  }

  function openWishlistModal() {
    const modal = document.getElementById('wishlistModal');
    const container = document.getElementById('wishlistItemsContainer');
    if (!modal || !container) return;

    const savedProds = allProducts.filter(p => localWishlist.has(p.id));

    if (savedProds.length === 0) {
      container.innerHTML = `
        <div class="text-center py-10 text-slate-400 space-y-2">
          <div class="text-3xl">❤️</div>
          <p class="font-bold text-slate-700 text-xs">No saved recovery items</p>
          <p class="text-[11px]">Click the heart icon on any product to save it here</p>
        </div>
      `;
    } else {
      let html = '';
      savedProds.forEach(p => {
        html += `
          <div class="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <img src="${p.primary_image}" class="w-14 h-14 object-cover rounded-xl bg-white border border-slate-100 flex-shrink-0">
            <div class="flex-1 min-w-0">
              <h5 class="text-xs font-bold text-slate-900 truncate">${p.name}</h5>
              <p class="text-[11px] text-brand-700 font-bold naira-sign">${formatNaira(p.price_min)}</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="window.quickAddProduct('${p.slug}'); window.closeWishlistModal();" class="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold">
                Add to Cart
              </button>
              <button onclick="window.toggleWishlist('${p.id}'); window.openWishlistModal();" class="text-slate-400 hover:text-rose-600 text-xs p-1">
                ✕
              </button>
            </div>
          </div>
        `;
      });
      container.innerHTML = html;
    }

    modal.classList.remove('hidden');
  }

  function closeWishlistModal() {
    const modal = document.getElementById('wishlistModal');
    if (modal) modal.classList.add('hidden');
  }

  // Recently Viewed Items (FR-DISC-05)
  function trackRecentlyViewed(slug) {
    let recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    recent = recent.filter(s => s !== slug);
    recent.unshift(slug);
    recent = recent.slice(0, 4);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    renderRecentlyViewed();
  }

  function renderRecentlyViewed() {
    const section = document.getElementById('recentlyViewedSection');
    const grid = document.getElementById('recentlyViewedGrid');
    if (!section || !grid) return;

    const recentSlugs = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    const matching = allProducts.filter(p => recentSlugs.includes(p.slug));

    if (matching.length === 0) {
      section.classList.add('hidden');
      return;
    }

    section.classList.remove('hidden');
    let html = '';
    matching.forEach(p => {
      html += `
        <div class="bg-white p-3 rounded-2xl border border-slate-200 flex items-center gap-3 cursor-pointer hover:border-brand-500 transition-colors" onclick="window.openPdpModal('${p.slug}')">
          <img src="${p.primary_image}" class="w-12 h-12 object-cover rounded-lg bg-slate-100 flex-shrink-0">
          <div class="min-w-0 flex-1">
            <h6 class="font-bold text-slate-900 text-[11px] truncate">${p.name}</h6>
            <span class="text-[11px] font-black text-brand-700 naira-sign">${formatNaira(p.price_min)}</span>
          </div>
        </div>
      `;
    });
    grid.innerHTML = html;
  }

  // Quick Add from Catalog
  async function quickAddProduct(slug) {
    try {
      const detail = await apiFetch(`/products/${slug}`);
      if (!detail.variants || detail.variants.length === 0) {
        showToast('No variants found', 'error');
        return;
      }
      const v = detail.variants[0];
      const res = await apiFetch('/cart/items', {
        method: 'POST',
        body: { product_variant_id: v.id, quantity: 1 }
      });
      cartData = res;
      updateCartUI();
      showToast(`Added ${detail.name} to cart!`, 'success');
      openCartDrawer();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  // Cart Management
  function updateCartUI() {
    const badge = document.getElementById('cartCountBadge');
    const drawerBadge = document.getElementById('drawerItemCountBadge');
    const drawerSubtotal = document.getElementById('drawerSubtotal');
    const list = document.getElementById('cartItemsList');
    const freeBar = document.getElementById('freeShippingBar');
    const freeText = document.getElementById('freeShippingText');
    const freePct = document.getElementById('freeShippingPercentage');

    const totalQty = cartData.total_items || 0;
    const subtotal = cartData.subtotal_ngn || 0;

    if (badge) badge.textContent = totalQty;
    if (drawerBadge) drawerBadge.textContent = `${totalQty} item${totalQty === 1 ? '' : 's'}`;
    if (drawerSubtotal) drawerSubtotal.textContent = formatNaira(subtotal);

    // Free shipping threshold (₦250,000 for Lagos - BR-03)
    const threshold = 250000;
    const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
    if (freeBar) freeBar.style.width = pct + '%';
    if (freePct) freePct.textContent = pct + '%';

    if (freeText) {
      if (subtotal >= threshold) {
        freeText.textContent = '🎉 You qualified for FREE Lagos Shipping!';
      } else {
        const remaining = threshold - subtotal;
        freeText.textContent = `Add ${formatNaira(remaining)} more for Free Lagos Delivery`;
      }
    }

    if (!list) return;

    if (!cartData.items || cartData.items.length === 0) {
      list.innerHTML = `
        <div class="text-center py-12 text-slate-400 space-y-3">
          <div class="text-4xl">🛒</div>
          <p class="text-sm font-semibold text-slate-600">Your cart is empty</p>
          <p class="text-xs">Browse clinical recovery equipment to add items</p>
        </div>
      `;
      return;
    }

    let itemsHtml = '';
    cartData.items.forEach(item => {
      const img = item.image_url || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=200&q=80';
      itemsHtml += `
        <div class="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <img src="${img}" alt="${item.product_name}" class="w-16 h-16 object-cover rounded-xl bg-white border border-slate-100 flex-shrink-0">
          <div class="flex-1 min-w-0">
            <h5 class="text-xs font-bold text-slate-900 truncate">${item.product_name}</h5>
            <p class="text-[11px] text-slate-500 mb-1">${item.variant_name} (${item.sku})</p>
            <span class="text-xs font-bold text-slate-900 naira-sign">${formatNaira(item.unit_price_ngn)}</span>
          </div>

          <div class="flex flex-col items-end gap-2">
            <button onclick="window.removeCartItem('${item.id}')" class="text-slate-400 hover:text-rose-600 text-xs p-1" title="Remove item">
              ✕
            </button>
            <div class="flex items-center border border-slate-300 rounded-lg bg-white overflow-hidden text-xs">
              <button onclick="window.updateCartQty('${item.id}', ${item.quantity - 1})" class="px-2 py-0.5 hover:bg-slate-100 font-bold">-</button>
              <span class="px-2 py-0.5 font-bold text-slate-800">${item.quantity}</span>
              <button onclick="window.updateCartQty('${item.id}', ${item.quantity + 1})" class="px-2 py-0.5 hover:bg-slate-100 font-bold">+</button>
            </div>
          </div>
        </div>
      `;
    });

    list.innerHTML = itemsHtml;
  }

  async function updateCartQty(itemId, newQty) {
    if (newQty <= 0) return removeCartItem(itemId);
    try {
      const res = await apiFetch(`/cart/items/${itemId}`, {
        method: 'PUT',
        body: { quantity: newQty }
      });
      cartData = res;
      updateCartUI();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  async function removeCartItem(itemId) {
    try {
      const res = await apiFetch(`/cart/items/${itemId}`, { method: 'DELETE' });
      cartData = res;
      updateCartUI();
      showToast('Item removed', 'info');
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  async function clearActiveCart() {
    if (!confirm('Clear all items from your cart?')) return;
    try {
      const res = await apiFetch('/cart/clear', { method: 'POST' });
      cartData = res;
      updateCartUI();
      showToast('Cart cleared', 'info');
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  function openCartDrawer() {
    const drawer = document.getElementById('cartDrawer');
    if (drawer) drawer.classList.remove('hidden');
  }

  function closeCartDrawer() {
    const drawer = document.getElementById('cartDrawer');
    if (drawer) drawer.classList.add('hidden');
  }

  // Product Comparison Tray
  function toggleCompare(id) {
    if (comparisonIds.has(id)) {
      comparisonIds.delete(id);
      showToast('Removed from comparison', 'info');
    } else {
      if (comparisonIds.size >= 3) {
        showToast('You can compare up to 3 products simultaneously', 'error');
        return;
      }
      comparisonIds.add(id);
      showToast('Added to specification comparison', 'success');
    }

    updateCompareBadge();
    renderProducts();
  }

  function updateCompareBadge() {
    const btn = document.getElementById('comparisonBarBtn');
    const badge = document.getElementById('compareCountBadge');
    if (!btn || !badge) return;

    badge.textContent = comparisonIds.size;
    if (comparisonIds.size > 0) {
      btn.classList.remove('hidden');
      btn.classList.add('flex');
    } else {
      btn.classList.add('hidden');
      btn.classList.remove('flex');
    }
  }

  async function openCompareModal() {
    if (comparisonIds.size === 0) {
      showToast('Select products to compare first', 'info');
      return;
    }

    const modal = document.getElementById('compareModal');
    const container = document.getElementById('compareTableContainer');
    if (!modal || !container) return;

    container.innerHTML = '<div class="py-12 text-center text-xs text-slate-500">Loading specification matrix...</div>';
    modal.classList.remove('hidden');

    try {
      const ids = Array.from(comparisonIds).join(',');
      const data = await apiFetch(`/products/compare?ids=${ids}`);

      if (!data || data.length === 0) {
        container.innerHTML = '<p class="text-center py-8 text-xs text-slate-500">No comparison data available.</p>';
        return;
      }

      const allSpecKeys = new Set();
      data.forEach(item => {
        Object.keys(item.specifications || {}).forEach(k => allSpecKeys.add(k));
      });

      let tableHtml = `
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-slate-200">
              <th class="p-3 bg-slate-50 font-bold text-slate-700 w-48">Feature / Metric</th>
              ${data.map(item => `
                <th class="p-3 bg-white font-bold text-slate-900 w-64 align-top">
                  <div class="space-y-2">
                    <img src="${item.product.primary_image}" class="w-full h-32 object-cover rounded-xl border border-slate-100">
                    <p class="font-extrabold text-sm line-clamp-2">${item.product.name}</p>
                    <p class="text-brand-600 font-black text-sm naira-sign">${formatNaira(item.product.price_min)}</p>
                    <button onclick="window.quickAddProduct('${item.product.slug}')" class="w-full py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold">
                      Add to Cart
                    </button>
                  </div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr>
              <td class="p-3 bg-slate-50 font-semibold text-slate-600">Brand</td>
              ${data.map(i => `<td class="p-3 text-slate-800 font-medium">${i.brand}</td>`).join('')}
            </tr>
            <tr>
              <td class="p-3 bg-slate-50 font-semibold text-slate-600">Official Warranty</td>
              ${data.map(i => `<td class="p-3 text-slate-800 font-medium">${i.warranty_months} Months Direct Replacement</td>`).join('')}
            </tr>
            <tr>
              <td class="p-3 bg-slate-50 font-semibold text-slate-600">Customer Rating</td>
              ${data.map(i => `<td class="p-3 text-amber-500 font-bold">★ ${i.product.rating_average} (${i.product.review_count} reviews)</td>`).join('')}
            </tr>
            ${Array.from(allSpecKeys).map(specKey => `
              <tr>
                <td class="p-3 bg-slate-50 font-semibold text-slate-600">${specKey}</td>
                ${data.map(i => `<td class="p-3 text-slate-700">${i.specifications[specKey] || '—'}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      container.innerHTML = tableHtml;
    } catch(err) {
      container.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
    }
  }

  function closeCompareModal() {
    const modal = document.getElementById('compareModal');
    if (modal) modal.classList.add('hidden');
  }

  // Product Detail Page (PDP)
  async function openPdpModal(slug) {
    const modal = document.getElementById('pdpModal');
    const content = document.getElementById('pdpContent');
    if (!modal || !content) return;

    trackRecentlyViewed(slug);
    content.innerHTML = '<div class="py-20 text-center text-xs text-slate-500">Loading clinical equipment details...</div>';
    modal.classList.remove('hidden');

    try {
      const prod = await apiFetch(`/products/${slug}`);
      
      const images = prod.images && prod.images.length ? prod.images : [{ image_url: prod.primary_image || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80' }];
      const variants = prod.variants || [];
      const specs = prod.specifications || [];
      const reviews = prod.reviews || [];

      window.currentPdpProduct = prod;
      window.selectedVariantId = variants.length ? variants[0].id : null;
      const isHeavy = (prod.category && prod.category.name.toLowerCase().includes('cardio')) || prod.name.toLowerCase().includes('treadmill');

      let html = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Gallery -->
          <div class="lg:col-span-6 space-y-4">
            <div class="aspect-square bg-slate-100 rounded-3xl overflow-hidden border border-slate-200">
              <img id="pdpMainImg" src="${images[0].image_url}" alt="${prod.name}" class="w-full h-full object-cover">
            </div>
            <div class="flex gap-2 overflow-x-auto pb-2">
              ${images.map((img) => `
                <img 
                  src="${img.image_url}" 
                  onclick="document.getElementById('pdpMainImg').src='${img.image_url}'" 
                  class="w-16 h-16 rounded-xl object-cover border-2 border-transparent hover:border-brand-500 cursor-pointer bg-slate-100 flex-shrink-0"
                >
              `).join('')}
            </div>
          </div>

          <!-- Product Info & Variant Form -->
          <div class="lg:col-span-6 space-y-5">
            <div>
              <span class="text-xs font-bold text-brand-600 uppercase tracking-wider">${prod.brand.name} • ${prod.category.name}</span>
              <h2 class="text-xl sm:text-2xl font-black text-slate-900 mt-1">${prod.name}</h2>
              <div class="flex items-center gap-2 mt-2 text-xs">
                <div class="flex text-amber-500">
                  ${'★'.repeat(Math.round(prod.rating_average || 5))}
                </div>
                <span class="font-bold text-slate-800">${prod.rating_average || 5.0}</span>
                <span class="text-slate-400">(${prod.review_count || 0} verified Nigerian buyer reviews)</span>
              </div>
            </div>

            <!-- Price & Stock Display -->
            <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <span class="text-[11px] text-slate-500 block font-medium">Nigerian Naira Price</span>
                <span id="pdpPriceDisplay" class="text-2xl font-black text-slate-900 naira-sign">
                  ${formatNaira(variants[0] ? variants[0].price_ngn : 0)}
                </span>
              </div>
              <div class="text-right">
                <span id="pdpStockBadge" class="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">
                  ● In Stock (Ikeja Main Warehouse)
                </span>
                <span class="text-[10px] text-slate-400 block mt-1">Official ${prod.warranty_months}-Month Warranty Included</span>
              </div>
            </div>

            ${isHeavy ? `
              <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                <span class="text-lg">🛠️</span>
                <span><strong>Complimentary White-Glove Installation (BR-05):</strong> Includes certified technician unboxing & assembly for deliveries within Lagos and Abuja municipal limits.</span>
              </div>
            ` : ''}

            <p class="text-xs text-slate-600 leading-relaxed">${prod.full_description || prod.short_description}</p>

            <!-- Variant Selector -->
            <div>
              <label class="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Select Specification Variant</label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2" id="pdpVariantGroup">
                ${variants.map((v, i) => `
                  <label class="border border-slate-200 rounded-xl p-3 flex items-center justify-between cursor-pointer hover:border-brand-500 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50/50">
                    <div class="text-xs">
                      <input type="radio" name="pdpVariant" value="${v.id}" ${i === 0 ? 'checked' : ''} onchange="window.handlePdpVariantChange('${v.id}')" class="accent-brand-600 mr-1.5">
                      <span class="font-bold text-slate-900">${v.variant_name}</span>
                    </div>
                    <span class="text-xs font-bold text-brand-700 naira-sign">${formatNaira(v.price_ngn)}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- Add to Cart Stepper & CTA -->
            <div class="flex gap-3 pt-2">
              <div class="flex items-center border border-slate-300 rounded-xl bg-white overflow-hidden text-sm">
                <button type="button" onclick="window.decrementPdpQty()" class="px-3 py-3 hover:bg-slate-100 font-bold">-</button>
                <input type="number" id="pdpQtyInput" value="1" min="1" max="10" class="w-12 text-center font-bold text-slate-900 focus:outline-none" readonly>
                <button type="button" onclick="window.incrementPdpQty()" class="px-3 py-3 hover:bg-slate-100 font-bold">+</button>
              </div>

              <button onclick="window.addPdpProductToCart()" class="flex-1 py-3.5 bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-bold rounded-xl text-xs shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
                <span>Add to Shopping Cart</span>
              </button>
            </div>

          </div>

        </div>

        <!-- Specifications Table & Reviews -->
        <div class="border-t border-slate-200 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 text-xs">
          
          <!-- Technical Specs -->
          <div class="lg:col-span-7 space-y-4">
            <h4 class="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <span>⚙️</span> Clinical Technical Specifications
            </h4>
            <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <dl class="divide-y divide-slate-200/60">
                <div class="py-2.5 flex justify-between">
                  <dt class="font-semibold text-slate-500">Official Warranty</dt>
                  <dd class="font-bold text-slate-900">${prod.warranty_months} Months Direct Replacement</dd>
                </div>
                ${specs.map(s => `
                  <div class="py-2.5 flex justify-between">
                    <dt class="font-semibold text-slate-500">${s.spec_key}</dt>
                    <dd class="font-bold text-slate-900">${s.spec_value}</dd>
                  </div>
                `).join('')}
              </dl>
            </div>
          </div>

          <!-- Verified Nigerian Reviews -->
          <div class="lg:col-span-5 space-y-4">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span>💬</span> Customer Reviews
              </h4>
              <span class="text-xs text-brand-700 font-bold">${reviews.length} Verified</span>
            </div>

            <div class="space-y-3 max-h-72 overflow-y-auto pr-1">
              ${reviews.length === 0 ? '<p class="text-slate-400 py-4">No reviews yet. Be the first to review!</p>' : reviews.map(r => `
                <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-900">${r.author_name}</span>
                    <span class="text-amber-500 font-black">${'★'.repeat(r.rating)}</span>
                  </div>
                  <p class="font-semibold text-slate-800 text-[11px]">${r.title || ''}</p>
                  <p class="text-slate-600 text-[11px]">${r.comment}</p>
                </div>
              `).join('')}
            </div>

            <!-- Submit Review Form -->
            <div class="pt-3 border-t border-slate-200 space-y-2">
              <span class="font-bold text-slate-900 block text-xs">Share Your Experience</span>
              <div class="flex gap-2">
                <select id="newReviewRating" class="px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
                  <option value="5">★★★★★ (5 Stars)</option>
                  <option value="4">★★★★☆ (4 Stars)</option>
                  <option value="3">★★★☆☆ (3 Stars)</option>
                </select>
                <input type="text" id="newReviewTitle" placeholder="Title (e.g. Relieved my sciatica!)" class="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs">
              </div>
              <textarea id="newReviewComment" rows="2" placeholder="Write your review..." class="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"></textarea>
              <button onclick="window.submitPdpReview('${prod.id}')" class="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs">
                Post Verified Review
              </button>
            </div>

          </div>

        </div>
      `;

      content.innerHTML = html;
    } catch(err) {
      content.innerHTML = `<p class="text-rose-600 text-center py-10 text-xs">${err.message}</p>`;
    }
  }

  function handlePdpVariantChange(variantId) {
    window.selectedVariantId = variantId;
    if (!window.currentPdpProduct) return;
    const v = window.currentPdpProduct.variants.find(x => x.id === variantId);
    if (v) {
      const priceEl = document.getElementById('pdpPriceDisplay');
      if (priceEl) priceEl.textContent = formatNaira(v.price_ngn);
      const stockEl = document.getElementById('pdpStockBadge');
      if (stockEl) {
        if (v.available_stock > 0) {
          stockEl.textContent = `● In Stock (${v.available_stock} units in Ikeja)`;
          stockEl.className = 'inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold';
        } else {
          stockEl.textContent = '✕ Out of Stock';
          stockEl.className = 'inline-flex items-center gap-1.5 px-3 py-1 bg-rose-100 text-rose-800 rounded-full text-xs font-bold';
        }
      }
    }
  }

  function incrementPdpQty() {
    const input = document.getElementById('pdpQtyInput');
    if (input && Number(input.value) < 10) input.value = Number(input.value) + 1;
  }
  function decrementPdpQty() {
    const input = document.getElementById('pdpQtyInput');
    if (input && Number(input.value) > 1) input.value = Number(input.value) - 1;
  }

  async function addPdpProductToCart() {
    if (!window.selectedVariantId) return;
    const qtyInput = document.getElementById('pdpQtyInput');
    const qty = qtyInput ? Number(qtyInput.value) : 1;

    try {
      const res = await apiFetch('/cart/items', {
        method: 'POST',
        body: { product_variant_id: window.selectedVariantId, quantity: qty }
      });
      cartData = res;
      updateCartUI();
      closePdpModal();
      showToast('Item added to cart!', 'success');
      openCartDrawer();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  async function submitPdpReview(productId) {
    const rating = document.getElementById('newReviewRating').value;
    const title = document.getElementById('newReviewTitle').value;
    const comment = document.getElementById('newReviewComment').value;

    if (!comment.trim()) {
      showToast('Please enter your review text', 'error');
      return;
    }

    try {
      await apiFetch(`/products/${productId}/reviews`, {
        method: 'POST',
        body: { rating: Number(rating), title, comment }
      });
      showToast('Thank you! Review submitted.', 'success');
      openPdpModal(window.currentPdpProduct.slug);
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  function closePdpModal() {
    const modal = document.getElementById('pdpModal');
    if (modal) modal.classList.add('hidden');
  }

  // 60-Second Wellness Quiz Modal
  function openQuizModal() {
    const modal = document.getElementById('quizModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    renderQuizStep(1);
  }

  function closeQuizModal() {
    const modal = document.getElementById('quizModal');
    if (!modal) return;
    modal.classList.add('hidden');
  }

  let quizState = {
    painPoint: 'desk_stiffness',
    intensity: 'moderate',
    budget: 'medium'
  };

  function renderQuizStep(step) {
    const container = document.getElementById('quizStepContainer');
    if (!container) return;

    if (step === 1) {
      container.innerHTML = `
        <div class="space-y-4 text-xs">
          <p class="font-semibold text-slate-700">Step 1 of 3: What primary tension or physical discomfort are you seeking to alleviate?</p>
          
          <div class="space-y-2">
            <button onclick="window.selectQuizPainPoint('desk_stiffness')" class="w-full p-4 rounded-xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 text-left transition-all">
              <span class="font-bold text-slate-900 block text-sm">💻 Cervical Neck & Upper Back Stiffness</span>
              <span class="text-slate-500 text-xs">Caused by prolonged computer work, desk ergonomics, and Lagos traffic posture.</span>
            </button>
            <button onclick="window.selectQuizPainPoint('post_workout')" class="w-full p-4 rounded-xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 text-left transition-all">
              <span class="font-bold text-slate-900 block text-sm">🏋️ Deep Muscle Soreness & Lactic Flush</span>
              <span class="text-slate-500 text-xs">Athletic post-training fatigue in quads, hamstrings, back, and calves.</span>
            </button>
            <button onclick="window.selectQuizPainPoint('foot_pain')" class="w-full p-4 rounded-xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 text-left transition-all">
              <span class="font-bold text-slate-900 block text-sm">🦶 Swollen Legs & Plantar Fasciitis</span>
              <span class="text-slate-500 text-xs">Fatigue from prolonged standing or walking; poor lymphatic circulation.</span>
            </button>
            <button onclick="window.selectQuizPainPoint('cardio_fitness')" class="w-full p-4 rounded-xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 text-left transition-all">
              <span class="font-bold text-slate-900 block text-sm">🏃 Low-Impact Cardiovascular Conditioning</span>
              <span class="text-slate-500 text-xs">Indoor home exercise equipment with knee-friendly hydraulic cushioning.</span>
            </button>
          </div>
        </div>
      `;
    } else if (step === 2) {
      container.innerHTML = `
        <div class="space-y-4 text-xs">
          <p class="font-semibold text-slate-700">Step 2 of 3: What intensity level do you prefer?</p>
          <div class="grid grid-cols-3 gap-3">
            <button onclick="window.selectQuizIntensity('mild')" class="p-4 rounded-xl border border-slate-200 hover:border-brand-500 text-center font-bold">
              Gentle / Soothing
            </button>
            <button onclick="window.selectQuizIntensity('moderate')" class="p-4 rounded-xl border border-slate-200 hover:border-brand-500 text-center font-bold bg-brand-50 border-brand-500 text-brand-900">
              Moderate Relief
            </button>
            <button onclick="window.selectQuizIntensity('intense')" class="p-4 rounded-xl border border-slate-200 hover:border-brand-500 text-center font-bold">
              Deep Athletic
            </button>
          </div>
          <button onclick="window.renderQuizStep(1)" class="text-slate-500 hover:underline">← Back</button>
        </div>
      `;
    } else if (step === 3) {
      finishQuiz();
    }
  }

  function selectQuizPainPoint(val) {
    quizState.painPoint = val;
    renderQuizStep(2);
  }
  function selectQuizIntensity(val) {
    quizState.intensity = val;
    renderQuizStep(3);
  }

  async function finishQuiz() {
    const container = document.getElementById('quizStepContainer');
    if (!container) return;

    container.innerHTML = '<div class="py-12 text-center text-xs text-slate-500">Formulating your personalized Nigerian wellness recommendation...</div>';

    try {
      const res = await apiFetch(`/quiz/recommendations?pain_point=${quizState.painPoint}&intensity=${quizState.intensity}`);
      
      let html = `
        <div class="space-y-4 text-xs">
          <div class="bg-brand-50 border border-brand-200 p-4 rounded-2xl">
            <span class="text-[10px] font-bold uppercase tracking-wider text-brand-800">RECOMMENDED PROTOCOL</span>
            <p class="text-slate-800 font-semibold text-sm mt-1">${res.recommendation_summary}</p>
          </div>

          <h5 class="font-bold text-slate-900 uppercase tracking-wider text-xs">Targeted Equipment Match:</h5>
          <div class="space-y-3">
            ${res.recommended_products.map(p => `
              <div class="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <img src="${p.primary_image}" class="w-16 h-16 object-cover rounded-lg bg-slate-100 flex-shrink-0">
                <div class="flex-1 min-w-0">
                  <h6 class="font-bold text-slate-900 truncate">${p.name}</h6>
                  <p class="text-[11px] text-slate-500">${p.brand_name} • 🛡️ ${p.warranty_months}M Warranty</p>
                  <span class="text-xs font-black text-brand-700 naira-sign">${formatNaira(p.price_min)}</span>
                </div>
                <button onclick="window.quickAddProduct('${p.slug}'); window.closeQuizModal();" class="px-3 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-lg text-xs">
                  Add to Cart
                </button>
              </div>
            `).join('')}
          </div>

          <button onclick="window.renderQuizStep(1)" class="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors">
            Retake Quiz
          </button>
        </div>
      `;

      container.innerHTML = html;
    } catch(err) {
      container.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
    }
  }

  // Multi-Step Checkout Implementation
  function setupCheckoutGeography() {
    const stateSelect = document.getElementById('checkoutState');
    if (!stateSelect || !window.NIGERIAN_STATES_AND_LGAS) return;

    let html = '';
    Object.keys(window.NIGERIAN_STATES_AND_LGAS).forEach(state => {
      html += `<option value="${state}" ${state === 'Lagos' ? 'selected' : ''}>${state}</option>`;
    });

    stateSelect.innerHTML = html;
    handleStateChange('Lagos');
  }

  function handleStateChange(state) {
    const lgaSelect = document.getElementById('checkoutLGA');
    if (!lgaSelect || !window.NIGERIAN_STATES_AND_LGAS) return;

    const lgas = window.NIGERIAN_STATES_AND_LGAS[state] || ['Central'];
    let html = '';
    lgas.forEach(l => {
      html += `<option value="${l}">${l}</option>`;
    });

    lgaSelect.innerHTML = html;
    recalculateShipping();
  }

  async function recalculateShipping() {
    const state = document.getElementById('checkoutState')?.value || 'Lagos';
    const lga = document.getElementById('checkoutLGA')?.value || 'Ikeja';
    const container = document.getElementById('shippingOptionsContainer');
    if (!container) return;

    container.innerHTML = '<div class="py-2 text-slate-400 text-xs">Calculating volumetric rates...</div>';

    try {
      const res = await apiFetch(`/checkout/calculate-shipping?subtotal=${cartData.subtotal_ngn || 0}`, {
        method: 'POST',
        body: {
          state: state,
          lga: lga,
          total_weight_kg: 2.5
        }
      });

      activeCheckout.shippingOptions = res.options || [];

      if (!res.options || res.options.length === 0) {
        container.innerHTML = '<p class="text-slate-400 text-xs">No courier routes found.</p>';
        return;
      }

      let html = '';
      res.options.forEach((opt, idx) => {
        html += `
          <label class="border border-slate-200 rounded-xl p-3 flex items-center justify-between cursor-pointer hover:border-brand-500 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50/50">
            <div class="flex items-center gap-2">
              <input type="radio" name="checkoutShippingCarrier" value="${opt.carrier_name}" ${idx === 0 ? 'checked' : ''} onchange="window.selectShippingOption(${opt.rate_ngn}, '${opt.carrier_name}')" class="accent-brand-600">
              <div>
                <span class="font-bold text-slate-900 block">${opt.carrier_name}</span>
                <span class="text-[11px] text-slate-500">${opt.estimated_delivery}</span>
              </div>
            </div>
            <span class="font-black text-brand-700 naira-sign">${opt.rate_ngn === 0 ? 'FREE' : formatNaira(opt.rate_ngn)}</span>
          </label>
        `;
      });

      container.innerHTML = html;
      selectShippingOption(res.options[0].rate_ngn, res.options[0].carrier_name);
    } catch(err) {
      container.innerHTML = `<p class="text-rose-600 text-xs">${err.message}</p>`;
    }
  }

  function selectShippingOption(rate, carrierName) {
    activeCheckout.shippingFee = rate;
    activeCheckout.carrier = carrierName;
    updateCheckoutTotals();
  }

  function updateCheckoutTotals() {
    const subtotal = cartData.subtotal_ngn || 0;
    const shipping = activeCheckout.shippingFee || 0;
    const discount = activeCheckout.discount || 0;
    const grand = Math.max(0, subtotal - discount + shipping);

    const subEl = document.getElementById('checkoutSubtotal');
    const shipEl = document.getElementById('checkoutShippingFee');
    const discRow = document.getElementById('checkoutDiscountRow');
    const discEl = document.getElementById('checkoutDiscountTotal');
    const grandEl = document.getElementById('checkoutGrandTotal');

    if (subEl) subEl.textContent = formatNaira(subtotal);
    if (shipEl) shipEl.textContent = shipping === 0 ? 'FREE' : formatNaira(shipping);
    
    if (discRow && discEl) {
      if (discount > 0) {
        discRow.classList.remove('hidden');
        discEl.textContent = '-' + formatNaira(discount);
      } else {
        discRow.classList.add('hidden');
      }
    }

    if (grandEl) grandEl.textContent = formatNaira(grand);
  }

  async function applyPromoCodeFromCheckout() {
    const code = document.getElementById('checkoutPromoInput')?.value.trim();
    const feedback = document.getElementById('promoFeedback');
    if (!code) return;

    try {
      const res = await apiFetch('/checkout/apply-promo', {
        method: 'POST',
        body: {
          promo_code: code,
          subtotal_ngn: cartData.subtotal_ngn
        }
      });

      activeCheckout.discount = res.discount_amount_ngn;
      activeCheckout.promoCode = res.promo_code;
      updateCheckoutTotals();

      if (feedback) {
        feedback.textContent = `✓ Voucher '${res.promo_code}' applied! You saved ${formatNaira(res.discount_amount_ngn)}`;
        feedback.className = 'text-[11px] mt-1.5 font-bold text-emerald-600 block';
      }
      showToast(`Voucher ${res.promo_code} applied!`, 'success');
    } catch(err) {
      if (feedback) {
        feedback.textContent = `✕ ${err.message}`;
        feedback.className = 'text-[11px] mt-1.5 font-bold text-rose-600 block';
      }
    }
  }

  function proceedToCheckout() {
    if (!cartData.items || cartData.items.length === 0) {
      showToast('Your cart is empty', 'error');
      return;
    }
    closeCartDrawer();
    const modal = document.getElementById('checkoutModal');
    if (modal) modal.classList.remove('hidden');

    if (currentUser) {
      document.getElementById('checkoutName').value = `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim();
      document.getElementById('checkoutEmail').value = currentUser.email || '';
      document.getElementById('checkoutPhone').value = currentUser.phone_number || '';
    }

    recalculateShipping();
  }

  function closeCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) modal.classList.add('hidden');
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('submitCheckoutBtn');
    if (btn) btn.disabled = true;

    const payload = {
      customer_name: document.getElementById('checkoutName').value.trim(),
      customer_email: document.getElementById('checkoutEmail').value.trim(),
      customer_phone: document.getElementById('checkoutPhone').value.trim(),
      shipping_street: document.getElementById('checkoutStreet').value.trim(),
      shipping_city: document.getElementById('checkoutCity').value.trim(),
      shipping_state: document.getElementById('checkoutState').value,
      shipping_lga: document.getElementById('checkoutLGA').value,
      shipping_carrier: activeCheckout.carrier,
      promo_code: activeCheckout.promoCode || null,
      payment_channel: document.querySelector('input[name="paymentChannel"]:checked')?.value || 'CARD'
    };

    try {
      const res = await apiFetch('/checkout/initiate', {
        method: 'POST',
        body: payload
      });

      pendingPayment = res;
      closeCheckoutModal();
      openPaystackModal(res);
      cartData = await apiFetch('/cart');
      updateCartUI();
    } catch(err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // Paystack Modal Simulation
  function openPaystackModal(paymentInfo) {
    const modal = document.getElementById('paystackModal');
    const amtEl = document.getElementById('paystackModalAmount');
    const refEl = document.getElementById('paystackRefDisplay');

    if (amtEl) amtEl.textContent = formatNaira(paymentInfo.amount_ngn);
    if (refEl) refEl.textContent = paymentInfo.payment_reference;
    if (modal) modal.classList.remove('hidden');
  }

  function cancelPaystackPayment() {
    const modal = document.getElementById('paystackModal');
    if (modal) modal.classList.add('hidden');
    showToast('Payment paused. Stock reservation lock active for 15 minutes.', 'info');
  }

  async function confirmPaystackPayment() {
    if (!pendingPayment) return;
    try {
      const res = await apiFetch('/payments/verify', {
        method: 'POST',
        body: { payment_reference: pendingPayment.payment_reference }
      });

      lastConfirmedWaybill = res.waybill_number;
      cancelPaystackPayment();
      openSuccessModal(res);
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  function openSuccessModal(verifyRes) {
    const modal = document.getElementById('orderSuccessModal');
    const ordEl = document.getElementById('successOrderNum');
    const wayEl = document.getElementById('successWaybillNum');

    if (ordEl) ordEl.textContent = verifyRes.order_number;
    if (wayEl) wayEl.textContent = verifyRes.waybill_number || 'GIGL-LOS-2026';
    if (modal) modal.classList.remove('hidden');
  }

  function closeSuccessModal() {
    const modal = document.getElementById('orderSuccessModal');
    if (modal) modal.classList.add('hidden');
  }

  function copySuccessWaybill() {
    if (lastConfirmedWaybill) {
      navigator.clipboard.writeText(lastConfirmedWaybill);
      showToast('Waybill copied to clipboard!', 'success');
    }
  }

  function trackFromSuccess() {
    closeSuccessModal();
    openTrackModal(lastConfirmedWaybill);
  }

  // Consignment Tracking Modal
  function openTrackModal(defaultRef = '') {
    const modal = document.getElementById('trackModal');
    const input = document.getElementById('trackInput');
    if (input && defaultRef) {
      input.value = defaultRef;
      performTracking();
    }
    if (modal) modal.classList.remove('hidden');
  }

  function closeTrackModal() {
    const modal = document.getElementById('trackModal');
    if (modal) modal.classList.add('hidden');
  }

  async function performTracking() {
    const ref = document.getElementById('trackInput')?.value.trim();
    const container = document.getElementById('trackResultContainer');
    if (!ref || !container) return;

    container.innerHTML = '<div class="py-6 text-center text-xs text-slate-500">Querying GIG Logistics API gateway...</div>';
    container.classList.remove('hidden');

    try {
      const res = await apiFetch(`/orders/track/${encodeURIComponent(ref)}`);
      
      let html = `
        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
          <div class="flex items-center justify-between border-b border-slate-200 pb-2">
            <div>
              <span class="text-[10px] text-slate-400 block">COURIER</span>
              <span class="font-extrabold text-slate-900">${res.courier_name}</span>
            </div>
            <div class="text-right">
              <span class="text-[10px] text-slate-400 block">ESTIMATED ARRIVAL</span>
              <span class="font-bold text-emerald-700">${res.estimated_delivery_date}</span>
            </div>
          </div>

          <div class="space-y-3 pt-2">
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Live Delivery Milestones:</span>
            <div class="relative pl-6 space-y-4 border-l-2 border-emerald-500 text-xs">
              ${res.events.map((ev, idx) => `
                <div class="relative">
                  <span class="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full ${idx === res.events.length - 1 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'} border-2 border-white"></span>
                  <p class="font-bold text-slate-900">${ev.status_description}</p>
                  <p class="text-[11px] text-slate-500">${ev.location} • ${new Date(ev.event_timestamp).toLocaleString('en-NG')}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      container.innerHTML = html;
    } catch(err) {
      container.innerHTML = `<p class="text-rose-600 text-center py-4 text-xs font-semibold">${err.message}</p>`;
    }
  }

  // Commercial Invoice View & Print (FR-CUST-01)
  async function viewInvoice(orderIdentifier) {
    const modal = document.getElementById('invoiceModal');
    const printArea = document.getElementById('invoicePrintArea');
    if (!modal || !printArea) return;

    printArea.innerHTML = '<div class="py-12 text-center text-xs text-slate-500">Generating commercial invoice...</div>';
    modal.classList.remove('hidden');

    try {
      const inv = await apiFetch(`/orders/${encodeURIComponent(orderIdentifier)}/invoice`);

      let html = `
        <!-- Invoice Header -->
        <div class="flex items-start justify-between border-b-2 border-slate-900 pb-6">
          <div>
            <h2 class="text-2xl font-black text-slate-900 tracking-tight">HEALTHY WAY GLOBAL</h2>
            <p class="text-[11px] text-slate-500 mt-0.5">Nigeria's Premier Physical Recovery Equipment Platform</p>
            <p class="text-[10px] text-slate-400">CAC RC: 1849204 • TIN: 24910294-0001</p>
            <p class="text-[10px] text-slate-400">Ikeja Central Distribution Hub, Lagos, Nigeria</p>
          </div>
          <div class="text-right">
            <h3 class="text-lg font-black text-brand-700">INVOICE</h3>
            <p class="font-mono font-bold text-slate-900 mt-1">${inv.invoice_number}</p>
            <p class="text-slate-500 text-[11px]">Date: ${new Date(inv.invoice_date).toLocaleDateString('en-NG')}</p>
            <span class="inline-block mt-2 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
              ${inv.payment_status}
            </span>
          </div>
        </div>

        <!-- Customer & Delivery Snapshot -->
        <div class="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div>
            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">BILLED & DELIVERED TO:</span>
            <p class="font-bold text-slate-900 text-sm mt-1">${inv.customer_name}</p>
            <p class="text-slate-600">${inv.customer_email}</p>
            <p class="text-slate-600">${inv.customer_phone}</p>
            <p class="text-slate-600 mt-1 font-medium">${inv.shipping_address}</p>
          </div>
          <div class="text-right space-y-1">
            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">LOGISTICS & PAYMENT:</span>
            <p class="text-slate-700">Order Ref: <strong class="font-mono text-slate-900">${inv.order_number}</strong></p>
            <p class="text-slate-700">GIGL Waybill: <strong class="font-mono text-brand-700">${inv.waybill_number || 'Awaiting Handover'}</strong></p>
            <p class="text-slate-700">Paystack Ref: <strong class="font-mono text-slate-600">${inv.payment_reference || 'N/A'}</strong></p>
          </div>
        </div>

        <!-- Items Table -->
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b-2 border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
              <th class="py-2.5">SKU</th>
              <th class="py-2.5">Description & Spec Variant</th>
              <th class="py-2.5 text-center">Qty</th>
              <th class="py-2.5 text-right">Unit Price</th>
              <th class="py-2.5 text-right">Amount (NGN)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${inv.items.map(i => `
              <tr>
                <td class="py-3 font-mono font-bold text-slate-700">${i.sku}</td>
                <td class="py-3 font-semibold text-slate-900">${i.description}</td>
                <td class="py-3 text-center font-bold">${i.quantity}</td>
                <td class="py-3 text-right naira-sign">${formatNaira(i.unit_price_ngn)}</td>
                <td class="py-3 text-right font-black naira-sign">${formatNaira(i.line_total_ngn)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Summary Totals -->
        <div class="flex justify-end pt-4 border-t border-slate-200">
          <div class="w-64 space-y-2 text-xs">
            <div class="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span class="font-bold naira-sign">${formatNaira(inv.subtotal_ngn)}</span>
            </div>
            <div class="flex justify-between text-slate-600">
              <span>Shipping Fee:</span>
              <span class="font-bold naira-sign">${inv.delivery_fee_ngn === 0 ? 'FREE' : formatNaira(inv.delivery_fee_ngn)}</span>
            </div>
            ${inv.discount_total_ngn > 0 ? `
              <div class="flex justify-between text-emerald-600 font-bold">
                <span>Voucher Discount:</span>
                <span class="naira-sign">-${formatNaira(inv.discount_total_ngn)}</span>
              </div>
            ` : ''}
            <div class="flex justify-between pt-2 border-t border-slate-900 text-sm font-black text-slate-900">
              <span>Grand Total:</span>
              <span class="text-brand-700 naira-sign">${formatNaira(inv.grand_total_ngn)}</span>
            </div>
          </div>
        </div>

        <div class="pt-6 border-t border-slate-200 text-center text-[10px] text-slate-400 space-y-1">
          <p>Thank you for choosing Healthy Way Global. All products carry a certified 1-Year Nigerian Direct Replacement Warranty.</p>
          <p>Customer Support Hotline: +234 800-HEALTHY • Email: care@healthywayglobal.ng</p>
        </div>
      `;

      printArea.innerHTML = html;
    } catch(err) {
      printArea.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
    }
  }

  function closeInvoiceModal() {
    const modal = document.getElementById('invoiceModal');
    if (modal) modal.classList.add('hidden');
  }

  function printInvoice() {
    window.print();
  }

  // Warehouse Picklist (FR-ORD-03)
  async function viewPicklist(orderIdentifier) {
    const modal = document.getElementById('picklistModal');
    const printArea = document.getElementById('picklistPrintArea');
    if (!modal || !printArea) return;

    printArea.innerHTML = '<div class="py-12 text-center text-xs text-slate-500">Generating digital picklist...</div>';
    modal.classList.remove('hidden');

    try {
      const pick = await apiFetch(`/orders/${encodeURIComponent(orderIdentifier)}/picklist`);

      let html = `
        <div class="flex justify-between items-start bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div>
            <span class="text-[10px] text-slate-400 uppercase tracking-wider block">CONSIGNMENT ORDER</span>
            <span class="font-mono font-bold text-sm text-slate-900">${pick.order_number}</span>
            <p class="text-slate-600 text-[11px] mt-1">Recipient: <strong>${pick.customer_name}</strong> (${pick.shipping_destination})</p>
          </div>
          <div class="text-right">
            <span class="text-[10px] text-slate-400 uppercase tracking-wider block">COURIER WAYBILL</span>
            <span class="font-mono font-bold text-sm text-brand-700">${pick.waybill_number || 'GIGL Pending'}</span>
          </div>
        </div>

        <div class="space-y-3 pt-2">
          <h5 class="text-xs font-bold text-slate-900 uppercase tracking-wider">Picking Route & SKU Bin Allocation:</h5>
          <div class="space-y-2">
            ${pick.items.map(item => `
              <div class="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <input type="checkbox" class="w-4 h-4 text-brand-600 rounded cursor-pointer">
                  <div>
                    <span class="font-mono font-black text-xs text-slate-900 block">${item.sku}</span>
                    <span class="text-slate-600 text-[11px]">${item.product_name} - ${item.variant_name}</span>
                    <span class="block text-[10px] font-bold text-brand-700 mt-0.5">📍 Bin Location: ${item.bin_location}</span>
                  </div>
                </div>
                <div class="text-right">
                  <span class="text-xs font-black text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">Qty: ${item.quantity}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="pt-4 border-t border-slate-200 flex justify-between items-center text-[11px] text-slate-500">
          <span>Picker Signature: _______________________</span>
          <span>QA Inspector: _______________________</span>
        </div>
      `;

      printArea.innerHTML = html;
    } catch(err) {
      printArea.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
    }
  }

  function closePicklistModal() {
    const modal = document.getElementById('picklistModal');
    if (modal) modal.classList.add('hidden');
  }

  function printPicklist() {
    window.print();
  }

  // Customer Account Portal (FR-CUST-01)
  function openAccountModal() {
    if (!currentUser) return openAuthModal();
    const modal = document.getElementById('customerAccountModal');
    const nameEl = document.getElementById('accountModalName');
    const emailEl = document.getElementById('accountModalEmail');
    const avatarEl = document.getElementById('accountModalAvatar');

    if (nameEl) nameEl.textContent = `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim() || 'Valued Customer';
    if (emailEl) emailEl.textContent = `${currentUser.email} • ${currentUser.phone_number || ''}`;
    if (avatarEl) avatarEl.textContent = (currentUser.first_name ? currentUser.first_name[0] : 'C').toUpperCase();

    switchAccountTab('orders');
    if (modal) modal.classList.remove('hidden');
  }

  function closeAccountModal() {
    const modal = document.getElementById('customerAccountModal');
    if (modal) modal.classList.add('hidden');
  }

  async function switchAccountTab(tab) {
    const tabOrders = document.getElementById('tabBtnOrders');
    const tabReturns = document.getElementById('tabBtnReturns');
    const tabAddrs = document.getElementById('tabBtnAddresses');
    const tabWish = document.getElementById('tabBtnWishlist');
    const container = document.getElementById('accountTabContent');

    [tabOrders, tabReturns, tabAddrs, tabWish].forEach(b => {
      if (b) {
        b.className = 'pb-2.5 border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition-colors';
      }
    });

    if (tab === 'orders' && tabOrders) tabOrders.className = 'pb-2.5 border-b-2 border-brand-600 text-brand-700';
    if (tab === 'returns' && tabReturns) tabReturns.className = 'pb-2.5 border-b-2 border-brand-600 text-brand-700';
    if (tab === 'addresses' && tabAddrs) tabAddrs.className = 'pb-2.5 border-b-2 border-brand-600 text-brand-700';
    if (tab === 'wishlist' && tabWish) tabWish.className = 'pb-2.5 border-b-2 border-brand-600 text-brand-700';

    if (!container) return;
    container.innerHTML = '<div class="py-12 text-center text-xs text-slate-400">Loading your data...</div>';

    if (tab === 'orders') {
      try {
        const orders = await apiFetch('/orders');
        if (!orders || orders.length === 0) {
          container.innerHTML = '<p class="text-center py-8 text-xs text-slate-500">You have not placed any orders yet.</p>';
          return;
        }

        let html = '<div class="space-y-3">';
        orders.forEach(o => {
          html += `
            <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span class="font-mono font-bold text-slate-900 block">${o.order_number}</span>
                <span class="text-[11px] text-slate-500">${new Date(o.created_at).toLocaleDateString('en-NG')} • ${o.total_items} items</span>
                <span class="font-extrabold text-slate-900 block mt-1 naira-sign">${formatNaira(o.grand_total_ngn)}</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px]">${o.order_status}</span>
                <button onclick="window.viewInvoice('${o.order_number}')" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold">
                  Invoice
                </button>
                <button onclick="window.openTrackModal('${o.order_number}')" class="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold">
                  Track
                </button>
              </div>
            </div>
          `;
        });
        html += '</div>';
        container.innerHTML = html;
      } catch(err) {
        container.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
      }
    } else if (tab === 'returns') {
      try {
        const returns = await apiFetch('/returns');
        let html = `
          <!-- New Return Form -->
          <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
            <h5 class="font-bold text-slate-900">Submit a 7-Day Return Request (RMA)</h5>
            <p class="text-[11px] text-slate-500">Hardware malfunction or shipping damage within 7 calendar days of delivery.</p>
            <form onsubmit="window.submitRmaForm(event)" class="space-y-2">
              <input type="text" id="rmaOrderIdInput" required placeholder="Enter Order Number (e.g. HWG-ORD-...)" class="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs">
              <select id="rmaReasonInput" class="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white">
                <option value="DEFECTIVE_MOTOR">Defective Motor / Does not turn on</option>
                <option value="BATTERY_FAULT">Battery does not hold charge</option>
                <option value="SHIPPING_DAMAGE">Damaged in transit by courier</option>
                <option value="WRONG_VARIANT_DELIVERED">Wrong variant received</option>
              </select>
              <textarea id="rmaNotesInput" rows="2" placeholder="Describe the malfunction..." class="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"></textarea>
              <input type="url" id="rmaProofInput" placeholder="Video/Photo Proof URL (Optional)" class="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs">
              <button type="submit" class="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-xs">
                Submit Return Request
              </button>
            </form>
          </div>

          <!-- Existing Returns -->
          <div class="space-y-2 pt-2">
            <h5 class="font-bold text-slate-900 text-xs uppercase tracking-wider">Your Filed RMA Requests:</h5>
            ${returns.length === 0 ? '<p class="text-slate-400 text-xs">No active return requests.</p>' : returns.map(r => `
              <div class="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span class="font-mono font-bold text-slate-900">${r.order_number}</span>
                  <p class="text-[11px] text-slate-600">${r.reason}: ${r.customer_notes || 'No notes'}</p>
                </div>
                <span class="px-2.5 py-1 bg-amber-100 text-amber-800 font-bold rounded-full text-[10px]">${r.status}</span>
              </div>
            `).join('')}
          </div>
        `;
        container.innerHTML = html;
      } catch(err) {
        container.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
      }
    } else if (tab === 'addresses') {
      try {
        const addresses = await apiFetch('/auth/addresses');
        let html = `
          <div class="space-y-3">
            ${addresses.length === 0 ? '<p class="text-slate-400 text-xs">No saved addresses yet.</p>' : addresses.map(a => `
              <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-slate-900">${a.recipient_name} (${a.phone_number})</span>
                  ${a.is_default ? '<span class="px-2 py-0.5 bg-brand-100 text-brand-800 font-bold rounded text-[10px]">Default</span>' : ''}
                </div>
                <p class="text-slate-600">${a.street_address}, ${a.lga}, ${a.city}, ${a.state} State</p>
              </div>
            `).join('')}
          </div>
        `;
        container.innerHTML = html;
      } catch(err) {
        container.innerHTML = `<p class="text-rose-600 text-center py-6 text-xs">${err.message}</p>`;
      }
    } else if (tab === 'wishlist') {
      const savedProds = allProducts.filter(p => localWishlist.has(p.id));
      if (savedProds.length === 0) {
        container.innerHTML = '<p class="text-center py-8 text-xs text-slate-500">Your wishlist is currently empty.</p>';
      } else {
        let html = '<div class="space-y-3">';
        savedProds.forEach(p => {
          html += `
            <div class="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <img src="${p.primary_image}" class="w-14 h-14 object-cover rounded-xl bg-white border border-slate-100 flex-shrink-0">
              <div class="flex-1 min-w-0">
                <h5 class="text-xs font-bold text-slate-900 truncate">${p.name}</h5>
                <p class="text-[11px] text-brand-700 font-bold naira-sign">${formatNaira(p.price_min)}</p>
              </div>
              <button onclick="window.quickAddProduct('${p.slug}'); window.closeAccountModal();" class="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold">
                Add to Cart
              </button>
            </div>
          `;
        });
        html += '</div>';
        container.innerHTML = html;
      }
    }
  }

  async function submitRmaForm(e) {
    e.preventDefault();
    const orderId = document.getElementById('rmaOrderIdInput')?.value.trim();
    const reason = document.getElementById('rmaReasonInput')?.value;
    const notes = document.getElementById('rmaNotesInput')?.value.trim();
    const proof = document.getElementById('rmaProofInput')?.value.trim();

    try {
      await apiFetch('/returns', {
        method: 'POST',
        body: {
          order_id: orderId,
          reason: reason,
          customer_notes: notes,
          proof_media_url: proof || null
        }
      });
      showToast('Return request filed successfully! Support will review within 24 hours.', 'success');
      switchAccountTab('returns');
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  function logoutUser() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    authToken = null;
    currentUser = null;
    closeAccountModal();
    updateAuthHeaderUI();
    showToast('Signed out successfully', 'info');
  }

  // Admin Console (FR-ADM-01, FR-INV-04, FR-ORD-03)
  async function openAdminModal() {
    const modal = document.getElementById('adminModal');
    const content = document.getElementById('adminModalContent');
    if (!modal || !content) return;

    modal.classList.remove('hidden');
    content.innerHTML = '<div class="py-16 text-center text-xs text-slate-500">Querying Executive Metrics & Inventory Store...</div>';

    try {
      const [metrics, inventory, orders, logs] = await Promise.all([
        apiFetch('/admin/metrics'),
        apiFetch('/admin/inventory'),
        apiFetch('/admin/orders'),
        apiFetch('/admin/audit-logs?limit=15')
      ]);

      let html = `
        <!-- KPI Metrics -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <span class="text-slate-400 block font-medium text-[10px] uppercase">Realized Revenue</span>
            <span class="text-xl font-black text-emerald-600 naira-sign">${formatNaira(metrics.total_revenue_ngn)}</span>
          </div>
          <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <span class="text-slate-400 block font-medium text-[10px] uppercase">Total Orders</span>
            <span class="text-xl font-black text-slate-900">${metrics.total_orders_count}</span>
          </div>
          <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <span class="text-slate-400 block font-medium text-[10px] uppercase">Pending Dispatch</span>
            <span class="text-xl font-black text-amber-600">${metrics.pending_dispatch_count}</span>
          </div>
          <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <span class="text-slate-400 block font-medium text-[10px] uppercase">Low-Stock Warnings</span>
            <span class="text-xl font-black ${metrics.low_stock_items_count > 0 ? 'text-rose-600' : 'text-slate-700'}">${metrics.low_stock_items_count}</span>
          </div>
        </div>

        <!-- Inventory Stock Control Table -->
        <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-3 p-4">
          <div class="flex items-center justify-between">
            <h4 class="font-bold text-slate-900 text-xs uppercase tracking-wider">Warehouse Stock Control</h4>
            <div class="flex items-center gap-2">
              <button onclick="window.triggerReconcileLocks()" class="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded text-[10px]">
                ⚡ Reconcile Expired Locks
              </button>
              <span class="text-[11px] text-slate-500">${inventory.length} Active SKUs</span>
            </div>
          </div>

          <div class="overflow-x-auto max-h-64">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="bg-slate-50 sticky top-0">
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="p-2">SKU</th>
                  <th class="p-2">Product & Variant</th>
                  <th class="p-2">On Hand</th>
                  <th class="p-2">Reserved (15m Lock)</th>
                  <th class="p-2">Available</th>
                  <th class="p-2">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${inventory.map(item => `
                  <tr>
                    <td class="p-2 font-mono font-bold text-slate-700">${item.sku}</td>
                    <td class="p-2 font-medium text-slate-900">${item.product_name} - ${item.variant_name}</td>
                    <td class="p-2 font-bold">${item.quantity_on_hand}</td>
                    <td class="p-2 text-amber-600 font-bold">${item.quantity_reserved}</td>
                    <td class="p-2"><span class="px-2 py-0.5 rounded-full ${item.available_stock <= 5 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'} font-black text-[10px]">${item.available_stock} Avail</span></td>
                    <td class="p-2">
                      <button onclick="window.promptRestock('${item.variant_id}', '${item.sku}')" class="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded text-[10px]">
                        + Restock
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Order Fulfillment Queue -->
        <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-3 p-4">
          <div class="flex items-center justify-between">
            <h4 class="font-bold text-slate-900 text-xs uppercase tracking-wider">Fulfillment & Courier Dispatch Queue</h4>
            <span class="text-[11px] text-slate-500">${orders.length} Total Orders</span>
          </div>

          <div class="overflow-x-auto max-h-64">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="bg-slate-50 sticky top-0">
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="p-2">Order #</th>
                  <th class="p-2">Customer</th>
                  <th class="p-2">Grand Total</th>
                  <th class="p-2">Status</th>
                  <th class="p-2">Fulfillment Tools</th>
                  <th class="p-2">Update Workflow</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${orders.slice(0, 10).map(ord => `
                  <tr>
                    <td class="p-2 font-mono font-bold text-slate-800">${ord.order_number}</td>
                    <td class="p-2">${ord.customer_name}</td>
                    <td class="p-2 font-bold naira-sign">${formatNaira(ord.grand_total_ngn)}</td>
                    <td class="p-2">
                      <span class="px-2 py-0.5 rounded font-bold text-[10px] ${ord.order_status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : ord.order_status === 'DISPATCHED' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'}">
                        ${ord.order_status}
                      </span>
                    </td>
                    <td class="p-2">
                      <button onclick="window.viewPicklist('${ord.order_number}')" class="px-2 py-1 bg-brand-50 hover:bg-brand-100 text-brand-800 rounded font-bold text-[10px]">
                        📋 Picklist
                      </button>
                    </td>
                    <td class="p-2">
                      <select onchange="window.handleAdminStatusUpdate('${ord.id}', this.value)" class="border border-slate-200 rounded p-1 text-[11px] bg-white">
                        <option value="">Change Status...</option>
                        <option value="PROCESSING">Set to PROCESSING</option>
                        <option value="DISPATCHED">Set to DISPATCHED (In Transit)</option>
                        <option value="DELIVERED">Set to DELIVERED</option>
                        <option value="CANCELLED">Cancel Order</option>
                      </select>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Immutable Audit Logs -->
        <div class="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
          <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Recent Regulatory Audit Log (Immutable)</span>
          <div class="space-y-1.5 max-h-40 overflow-y-auto font-mono text-[11px] text-slate-600">
            ${logs.map(l => `
              <div class="p-2 bg-white rounded border border-slate-200 flex justify-between gap-2">
                <span>[${new Date(l.created_at).toLocaleTimeString()}] <strong>${l.action}</strong>: ${l.details}</span>
                <span class="text-slate-400 flex-shrink-0">${l.ip_address}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      content.innerHTML = html;
    } catch(err) {
      content.innerHTML = `<p class="text-rose-600 text-center py-8 text-xs font-bold">Access restricted to authorized staff roles.<br><br>Error: ${err.message}</p>`;
    }
  }

  function closeAdminModal() {
    const modal = document.getElementById('adminModal');
    if (modal) modal.classList.add('hidden');
  }

  async function triggerReconcileLocks() {
    try {
      const res = await apiFetch('/checkout/reconcile-expired-reservations', { method: 'POST' });
      showToast(res.message, 'success');
      openAdminModal();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  async function promptRestock(variantId, sku) {
    const qtyStr = prompt(`Enter replenishment quantity for SKU ${sku}:`, "20");
    if (!qtyStr || isNaN(qtyStr)) return;
    const qty = parseInt(qtyStr, 10);
    if (qty <= 0) return;

    try {
      await apiFetch('/admin/inventory/adjust', {
        method: 'POST',
        body: {
          product_variant_id: variantId,
          quantity_changed: qty,
          reason: 'STAFF_CONSOLE_RESTOCK',
          notes: 'Replenished via Admin Console'
        }
      });
      showToast(`SKU ${sku} replenished by +${qty}!`, 'success');
      openAdminModal();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAdminStatusUpdate(orderId, newStatus) {
    if (!newStatus) return;
    try {
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: 'PUT',
        body: {
          order_status: newStatus,
          notes: `Updated to ${newStatus} via Admin Console`
        }
      });
      showToast(`Order status updated to ${newStatus}!`, 'success');
      openAdminModal();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  // Auth Handlers
  function openAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.add('hidden');
  }

  function fillDemoCredentials(type) {
    if (type === 'admin') {
      document.getElementById('authIdentifier').value = 'admin@healthywayglobal.ng';
      document.getElementById('authPassword').value = 'AdminPassword@2026';
    } else {
      document.getElementById('authIdentifier').value = 'chidi@example.com';
      document.getElementById('authPassword').value = 'CustomerPassword@2026';
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const identifier = document.getElementById('authIdentifier').value.trim();
    const password = document.getElementById('authPassword').value;

    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: { identifier, password }
      });

      authToken = res.access_token;
      currentUser = {
        id: res.user_id,
        email: res.email,
        first_name: res.first_name,
        last_name: res.last_name,
        role: res.role
      };

      localStorage.setItem(TOKEN_KEY, authToken);
      localStorage.setItem(USER_KEY, JSON.stringify(currentUser));

      updateAuthHeaderUI();
      closeAuthModal();
      showToast(`Welcome back, ${currentUser.first_name}!`, 'success');

      if (sessionToken) {
        try {
          cartData = await apiFetch('/cart/merge', {
            method: 'POST',
            body: { session_token: sessionToken }
          });
          updateCartUI();
        } catch(e) {}
      }
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  // OTP Verification (FR-AUTH-03)
  let pendingOtpIdentifier = '';
  function openOtpModal(ident) {
    pendingOtpIdentifier = ident;
    const modal = document.getElementById('otpModal');
    if (modal) modal.classList.remove('hidden');
  }

  async function submitOtpVerification() {
    const code = document.getElementById('otpCodeInput')?.value.trim();
    if (!code) {
      showToast('Please enter the 6-digit OTP code', 'error');
      return;
    }

    try {
      const res = await apiFetch('/auth/verify-otp', {
        method: 'POST',
        body: {
          identifier: pendingOtpIdentifier || 'admin@healthywayglobal.ng',
          otp_code: code
        }
      });

      authToken = res.access_token;
      currentUser = {
        id: res.user_id,
        email: res.email,
        first_name: res.first_name,
        last_name: res.last_name,
        role: res.role
      };

      localStorage.setItem(TOKEN_KEY, authToken);
      localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
      updateAuthHeaderUI();
      document.getElementById('otpModal')?.classList.add('hidden');
      showToast('Phone verified successfully! Signed in.', 'success');
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  // Filter Event Handlers
  window.filterByCategory = function(slug) {
    currentFilters.category = slug;
    renderCategoryChips();
    refreshProductList();
  };

  window.handleBrandChange = function(slug) {
    currentFilters.brand = slug;
    refreshProductList();
  };

  window.handleSearchDebounced = function(val) {
    currentFilters.search = val.trim();
    refreshProductList();
  };

  window.triggerSearch = function() {
    const val = document.getElementById('globalSearchInput')?.value || '';
    currentFilters.search = val.trim();
    const sidebarInput = document.getElementById('sidebarSearchInput');
    if (sidebarInput) sidebarInput.value = val;
    refreshProductList();
    document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' });
  };

  window.handlePriceSlider = function(val) {
    currentFilters.maxPrice = Number(val);
    const label = document.getElementById('priceRangeLabel');
    if (label) label.textContent = formatNaira(val);
    refreshProductList();
  };

  window.handleInStockToggle = function(checked) {
    currentFilters.inStockOnly = checked;
    renderProducts();
  };

  window.handleSortChange = function(val) {
    currentFilters.sort = val;
    refreshProductList();
  };

  window.resetFilters = function() {
    currentFilters = {
      category: '',
      brand: '',
      maxPrice: 800000,
      search: '',
      inStockOnly: false,
      sort: 'newest'
    };
    const s1 = document.getElementById('globalSearchInput');
    const s2 = document.getElementById('sidebarSearchInput');
    const sl = document.getElementById('priceRangeSlider');
    const lbl = document.getElementById('priceRangeLabel');
    const tgl = document.getElementById('inStockToggle');

    if (s1) s1.value = '';
    if (s2) s2.value = '';
    if (sl) sl.value = 800000;
    if (lbl) lbl.textContent = '₦800,000';
    if (tgl) tgl.checked = false;

    renderCategoryChips();
    renderBrandFilters();
    refreshProductList();
  };

  window.copyPromoCode = function(code) {
    navigator.clipboard.writeText(code);
    showToast(`Voucher ${code} copied to clipboard!`, 'success');
  };

  window.quickAddHeroProduct = function() {
    quickAddProduct('healthyway-pro-percussion-massage-gun');
  };

  // Expose Functions Globally
  window.openCartDrawer = openCartDrawer;
  window.closeCartDrawer = closeCartDrawer;
  window.updateCartQty = updateCartQty;
  window.removeCartItem = removeCartItem;
  window.clearActiveCart = clearActiveCart;
  window.quickAddProduct = quickAddProduct;

  window.toggleCompare = toggleCompare;
  window.openCompareModal = openCompareModal;
  window.closeCompareModal = closeCompareModal;

  window.toggleWishlist = toggleWishlist;
  window.openWishlistModal = openWishlistModal;
  window.closeWishlistModal = closeWishlistModal;

  window.openPdpModal = openPdpModal;
  window.closePdpModal = closePdpModal;
  window.handlePdpVariantChange = handlePdpVariantChange;
  window.incrementPdpQty = incrementPdpQty;
  window.decrementPdpQty = decrementPdpQty;
  window.addPdpProductToCart = addPdpProductToCart;
  window.submitPdpReview = submitPdpReview;

  window.openQuizModal = openQuizModal;
  window.closeQuizModal = closeQuizModal;
  window.renderQuizStep = renderQuizStep;
  window.selectQuizPainPoint = selectQuizPainPoint;
  window.selectQuizIntensity = selectQuizIntensity;

  window.proceedToCheckout = proceedToCheckout;
  window.closeCheckoutModal = closeCheckoutModal;
  window.handleStateChange = handleStateChange;
  window.recalculateShipping = recalculateShipping;
  window.selectShippingOption = selectShippingOption;
  window.applyPromoCodeFromCheckout = applyPromoCodeFromCheckout;
  window.handleCheckoutSubmit = handleCheckoutSubmit;

  window.openPaystackModal = openPaystackModal;
  window.cancelPaystackPayment = cancelPaystackPayment;
  window.confirmPaystackPayment = confirmPaystackPayment;

  window.openSuccessModal = openSuccessModal;
  window.closeSuccessModal = closeSuccessModal;
  window.copySuccessWaybill = copySuccessWaybill;
  window.trackFromSuccess = trackFromSuccess;

  window.openTrackModal = openTrackModal;
  window.closeTrackModal = closeTrackModal;
  window.performTracking = performTracking;

  window.openAccountModal = openAccountModal;
  window.closeAccountModal = closeAccountModal;
  window.switchAccountTab = switchAccountTab;
  window.submitRmaForm = submitRmaForm;
  window.logoutUser = logoutUser;

  window.viewInvoice = viewInvoice;
  window.closeInvoiceModal = closeInvoiceModal;
  window.printInvoice = printInvoice;

  window.viewPicklist = viewPicklist;
  window.closePicklistModal = closePicklistModal;
  window.printPicklist = printPicklist;

  window.openAdminModal = openAdminModal;
  window.closeAdminModal = closeAdminModal;
  window.promptRestock = promptRestock;
  window.handleAdminStatusUpdate = handleAdminStatusUpdate;
  window.triggerReconcileLocks = triggerReconcileLocks;

  window.handleAuthBtnClick = handleAuthBtnClick;
  window.openAuthModal = openAuthModal;
  window.closeAuthModal = closeAuthModal;
  window.fillDemoCredentials = fillDemoCredentials;
  window.handleAuthSubmit = handleAuthSubmit;
  window.openOtpModal = openOtpModal;
  window.submitOtpVerification = submitOtpVerification;

  // Boot
  document.addEventListener('DOMContentLoaded', init);
})();
