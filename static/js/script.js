/* ═══════════════════════════════════════════════════════════════
   LUXE RESALE — Frontend Script
   ═══════════════════════════════════════════════════════════════ */

// ── State ──────────────────────────────────────────────────────
let allResults  = [];
let wishlist    = JSON.parse(localStorage.getItem('luxe_wishlist') || '[]');

// ── DOM refs ───────────────────────────────────────────────────
const searchForm      = document.getElementById('searchForm');
const searchInput     = document.getElementById('searchInput');
const resultsGrid     = document.getElementById('resultsGrid');
const resultsSection  = document.getElementById('resultsSection');
const loaderOverlay   = document.getElementById('loaderOverlay');
const emptyState      = document.getElementById('emptyState');
const filtersBar      = document.getElementById('filtersBar');
const aiBanner        = document.getElementById('aiBanner');
const aiBannerText    = document.getElementById('aiBannerText');
const filterBrand     = document.getElementById('filterBrand');
const filterCondition = document.getElementById('filterCondition');
const filterSort      = document.getElementById('filterSort');
const resultCount     = document.getElementById('resultCount');
const wishlistCount   = document.getElementById('wishlist-count');
const toast           = document.getElementById('toast');

// ── Init ───────────────────────────────────────────────────────
updateWishlistBadge();

// ── Search form ────────────────────────────────────────────────
searchForm.addEventListener('submit', e => {
  e.preventDefault();
  const q = searchInput.value.trim();
  if (q) doSearch(q);
});

// Quick-tag pills
document.querySelectorAll('.tag').forEach(btn => {
  btn.addEventListener('click', () => {
    searchInput.value = btn.dataset.q;
    doSearch(btn.dataset.q);
  });
});

// Filter & sort listeners
[filterBrand, filterCondition, filterSort].forEach(el =>
  el.addEventListener('change', applyFilters)
);

// ── Core search ────────────────────────────────────────────────
async function doSearch(query) {
  showLoader(true);
  hideAll();

  try {
    const res  = await fetch('/search', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ query }),
    });
    const data = await res.json();

    if (data.error) { showEmpty(); return; }

    allResults = data.results || [];
    showAIBanner(data.query_info);
    filtersBar.style.display = '';
    applyFilters();

  } catch (err) {
    console.error(err);
    showToast('⚠ Network error. Please try again.');
    showEmpty();
  } finally {
    showLoader(false);
  }
}

// ── Filter + sort ──────────────────────────────────────────────
function applyFilters() {
  const brand     = filterBrand.value.toLowerCase();
  const condition = filterCondition.value.toLowerCase();
  const sort      = filterSort.value;

  let items = [...allResults];

  if (brand)     items = items.filter(i => i.title.toLowerCase().includes(brand));
  if (condition) items = items.filter(i => (i.condition || '').toLowerCase().includes(condition));

  if (sort === 'price-asc')  items.sort((a,b) => parseFloat(a.price) - parseFloat(b.price));
  if (sort === 'price-desc') items.sort((a,b) => parseFloat(b.price) - parseFloat(a.price));

  renderResults(items);
}

// ── Render ─────────────────────────────────────────────────────
function renderResults(items) {
  if (!items.length) { showEmpty(); return; }

  resultsGrid.innerHTML = items.map((item, i) => cardHTML(item, i)).join('');
  resultsSection.style.display = '';
  emptyState.style.display = 'none';
  resultCount.textContent = `${items.length} piece${items.length !== 1 ? 's' : ''} found`;

  // Stagger animation delays
  resultsGrid.querySelectorAll('.card').forEach((c, i) => {
    c.style.animationDelay = `${i * 0.06}s`;
  });

  // Wishlist button events
  resultsGrid.querySelectorAll('.wishlist-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleWishlist(btn));
  });
}

function cardHTML(item, i) {
  const inWishlist = wishlist.some(w => w.url === item.url);
  const priceNum   = parseFloat(item.price);
  const priceStr   = isNaN(priceNum) ? item.price : priceNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const imgFallback = `https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80`;

  return `
    <article class="card" data-url="${esc(item.url)}">
      <div class="card-img-wrap">
        <img
          src="${esc(item.image || imgFallback)}"
          alt="${esc(item.title)}"
          loading="lazy"
          onerror="this.src='${imgFallback}'"
        />
        <span class="card-condition">${esc(item.condition || 'Used')}</span>
        <button
          class="wishlist-btn ${inWishlist ? 'active' : ''}"
          data-item='${JSON.stringify(item).replace(/'/g, "&#39;")}'
          title="${inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}"
        >${inWishlist ? '♥' : '♡'}</button>
      </div>
      <div class="card-body">
        <h3 class="card-title">${esc(item.title)}</h3>
        <div class="card-meta">
          <div class="card-price">
            <span class="card-currency">${esc(item.currency || 'USD')}</span>${priceStr}
          </div>
          ${item.seller ? `<span class="card-seller">@${esc(item.seller)}</span>` : ''}
        </div>
        <a href="${esc(item.url)}" target="_blank" rel="noopener" class="card-link">
          View on eBay →
        </a>
      </div>
    </article>`;
}

// ── Wishlist ───────────────────────────────────────────────────
function toggleWishlist(btn) {
  const item = JSON.parse(btn.dataset.item);
  const idx  = wishlist.findIndex(w => w.url === item.url);

  if (idx === -1) {
    wishlist.push(item);
    btn.textContent = '♥';
    btn.classList.add('active');
    showToast('✦ Added to Wishlist');
  } else {
    wishlist.splice(idx, 1);
    btn.textContent = '♡';
    btn.classList.remove('active');
    showToast('Removed from Wishlist');
  }

  localStorage.setItem('luxe_wishlist', JSON.stringify(wishlist));
  updateWishlistBadge();
}

function updateWishlistBadge() {
  wishlistCount.textContent = wishlist.length;
}

// ── AI Banner ──────────────────────────────────────────────────
function showAIBanner(info) {
  if (!info) return;
  const parts = [];
  if (info.brand)    parts.push(`Brand: <strong>${info.brand}</strong>`);
  if (info.category) parts.push(`Category: <strong>${info.category}</strong>`);
  if (info.price_range) {
    const pr = info.price_range;
    if (pr.min && pr.max) parts.push(`Price: <strong>${pr.min}–${pr.max}</strong>`);
    else if (pr.max)      parts.push(`Price: <strong>under ${pr.max}</strong>`);
    else if (pr.min)      parts.push(`Price: <strong>over ${pr.min}</strong>`);
  }
  if (parts.length) {
    aiBannerText.innerHTML = `✦ AI detected — ${parts.join(' &nbsp;·&nbsp; ')}`;
    aiBanner.style.display = '';
  }
}

// ── UI helpers ─────────────────────────────────────────────────
function showLoader(on) { loaderOverlay.style.display = on ? 'flex' : 'none'; }

function hideAll() {
  resultsSection.style.display = 'none';
  emptyState.style.display = 'none';
  aiBanner.style.display = 'none';
  filtersBar.style.display = 'none';
}

function showEmpty() {
  emptyState.style.display = '';
  resultsSection.style.display = 'none';
}

let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
