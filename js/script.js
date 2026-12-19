const html = document.documentElement;
const $ = function (id) { return document.getElementById(id); };

const state = {
  cart: [],
  favs: [],
  tab: 'featured',
  drawer: 'cart',
  currency: 'USD'
};

const EGP_RATE = 50;

// Saved data (cart, favorites, currency)
function saveState() {
  try {
    localStorage.setItem('kg_cart_v2', JSON.stringify(state.cart));
    localStorage.setItem('kg_favs_v2', JSON.stringify(state.favs));
  } catch (e) {}
}
(function loadState() {
  try {
    const cart = JSON.parse(localStorage.getItem('kg_cart_v2') || '[]');
    const favs = JSON.parse(localStorage.getItem('kg_favs_v2') || '[]');
    const known = function (id) { return PRODUCTS.some(function (p) { return p.id === id; }); };
    if (Array.isArray(cart)) state.cart = cart.filter(function (i) { return i && known(i.id) && i.qty > 0; });
    if (Array.isArray(favs)) state.favs = favs.filter(known);
    if (localStorage.getItem('kg_currency') === 'EGP') state.currency = 'EGP';
  } catch (e) {}
})();

// Governorates and shipping (EGP)
const GOV_MAP = {
  'Cairo': ['Nasr City', 'Maadi', 'Heliopolis', 'New Cairo'],
  'Giza': ['Dokki', 'Mohandessin', 'Haram', '6th of October'],
  'Qalyubia': ['Banha', 'Shubra El Kheima', 'Obour'],
  'Monufia': ['Shebin El Kom', 'Menouf', 'Sadat City', 'Ashmoun'],
  'Gharbia': ['Tanta', 'El Mahalla El Kubra', 'Kafr El Zayat'],
  'Dakahlia': ['Mansoura', 'Talkha', 'Mit Ghamr'],
  'Kafr El Sheikh': ['Kafr El Sheikh', 'Desouk'],
  'Beheira': ['Damanhour', 'Kafr El Dawwar'],
  'Damietta': ['Damietta', 'New Damietta'],
  'Sharqia': ['Zagazig', '10th of Ramadan', 'Belbeis'],
  'Fayoum': ['Fayoum', 'Itsa'],
  'Beni Suef': ['Beni Suef', 'Wasta'],
  'Minya': ['Minya', 'Mallawi'],
  'Assiut': ['Assiut', 'Dairut'],
  'Sohag': ['Sohag', 'Girga'],
  'Qena': ['Qena', 'Nag Hammadi'],
  'Luxor': ['Luxor', 'Esna'],
  'Aswan': ['Aswan', 'Kom Ombo'],
  'Red Sea': ['Hurghada', 'Safaga', 'Marsa Alam'],
  'North Sinai': ['Arish', 'Sheikh Zuweid'],
  'South Sinai': ['Sharm El Sheikh', 'Dahab'],
  'New Valley': ['Kharga', 'Dakhla']
};
const UNSUPPORTED_GOVS = ['Red Sea', 'North Sinai', 'South Sinai', 'New Valley'];
const PHONE_PATTERN = /^(?:\+20|0020|0)?1[0125]\d{8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BOT_TOKEN = '9172713222:AAHmvYQh86OvzATN5WviwLKVUnB3hje5JsM';
const CHAT_ID = '1136146826';

const TXT = {
  add: 'Add to cart', products: 'products', skin: 'Skin Care', hair: 'Hair Care', home: 'Home',
  cart: 'Shopping Cart', favs: 'Favorites', emptyCart: 'Your cart is empty.', emptyFav: 'No products in your favorites.',
  total: 'Total', checkout: 'Checkout', remove: 'Remove', toCart: 'Move to cart',
  toastAdd: 'Added to cart', toastFav: 'Added to favorites', toastFavOff: 'Removed from favorites', toastMove: 'Moved to cart',
  sent: 'Your message was sent. We will reply soon.', thanks: 'Thanks for subscribing!', badMail: 'Please enter a valid email.',
  ingredients: 'Ingredients:', suggested: 'Suitable for:', priceNote: 'Price is approximate',
  coTitle: 'Order & Delivery Details', coSum: 'Order details', itemsTotal: 'Items total', shipping: 'Shipping',
  name: 'Name', phone: 'Phone number', gov: 'Governorate', area: 'Area', address: 'Detailed address',
  pickGov: 'Select governorate', pickArea: 'Select area',
  badName: 'Please enter a valid name', badPhone: 'Please enter a valid Egyptian mobile number, e.g. 01012345678',
  noDelivery: 'Sorry, we do not deliver to this governorate at the moment.',
  errReq: 'Please complete all required fields.',
  confirm: 'Confirm order', ready: 'Your order is ready', orderNo: 'Order number', copy: 'Copy order details', copied: 'Order copied', close: 'Close'
};
function t(key) { return TXT[key]; }

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function byId(id) { return PRODUCTS.find(function (p) { return p.id === id; }); }
function hasImg(p) { return p.img !== ''; }
function isFav(id) { return state.favs.includes(id); }
function typeOf(p) { return p.line === 'hair' ? p.hairType : p.skinType; }

// Text used by every search box (name, brand, category and ingredients)
function searchOf(p) {
  return (p.name + ' ' + p.brand + ' ' + p.category + ' ' + p.ingredients).toLowerCase();
}

// Splits "Sensitive, combination; patch test" into separate filter words
function typeTokens(text) {
  const tokens = [];
  String(text).split(/[,;]/).forEach(function (part) {
    let token = part.replace(/\(.*?\)/g, '').trim().toLowerCase();
    if (token === '' || token.includes('patch test') || token.indexOf('avoid') === 0) return;
    if (token === 'most skin types') token = 'all skin types';
    if (!tokens.includes(token)) tokens.push(token);
  });
  return tokens;
}

// Prices: the products are priced in USD, EGP uses a fixed rate
function money(usd) {
  if (state.currency === 'EGP') return 'EGP ' + Math.round(usd * EGP_RATE).toLocaleString('en-US');
  return usdText(usd);
}
function moneyEgp(egp) {
  if (state.currency === 'EGP') return 'EGP ' + egp.toLocaleString('en-US');
  return usdText(egp / EGP_RATE);
}
function usdText(n) {
  const r = Math.round(n * 100) / 100;
  return '$' + (Number.isInteger(r) ? r : r.toFixed(2));
}
function plainEgp(egp) { return egp.toLocaleString('en-US') + ' EGP'; }

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { el.classList.remove('show'); }, 2400);
}
const HEART = '<i class="fa-regular fa-heart" aria-hidden="true"></i>';

// Currency switch (top bar)
function setCurrency(code) {
  state.currency = code;
  try { localStorage.setItem('kg_currency', code); } catch (e) {}
  $('usd').classList.toggle('active', code === 'USD');
  $('egp').classList.toggle('active', code === 'EGP');
  document.dispatchEvent(new CustomEvent('currencychange'));
}
$('usd').addEventListener('click', function () { setCurrency('USD'); });
$('egp').addEventListener('click', function () { setCurrency('EGP'); });

document.addEventListener('currencychange', function () {
  renderHome();
  if ($('overlay').classList.contains('open')) renderDrawer();
  if ($('checkout').classList.contains('open') && $('coForm') && !$('coForm').hidden) refreshTotals();
});

// Light / dark mode
function applyTheme(mode) {
  html.setAttribute('data-theme', mode);
  try { localStorage.setItem('kg_theme', mode); } catch (e) {}

  const icon = $('themeBtn').querySelector('i');
  icon.className = mode === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
}
$('themeBtn').addEventListener('click', function () {
  applyTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

// Home page: product cards, tabs and carousel
function card(p) {
  const image = hasImg(p) ? '<img src="' + p.img + '" alt="' + esc(p.name) + '" loading="lazy">' : '<div class="no-img">' + esc(p.brand.slice(0, 2)) + '</div>';
  return '<div class="card">' +
    '<div class="card-img" data-open="' + p.id + '">' + image +
      '<button class="fav-btn ' + (isFav(p.id) ? 'on' : '') + '" data-fav="' + p.id + '" aria-label="Favorite">' + HEART + '</button></div>' +
    '<div class="card-body">' +
      '<div class="card-brand">' + esc(p.brand) + ' · ' + esc(p.category) + '</div>' +
      '<h3 class="card-name" data-open="' + p.id + '">' + esc(p.name) + '</h3>' +
      '<span class="card-tag">' + esc(typeOf(p)) + '</span>' +
      '<div class="card-row"><span class="card-price">' + money(p.price) + '</span>' +
      '<button class="card-btn" data-add="' + p.id + '">' + t('add') + '</button></div>' +
    '</div></div>';
}

function brandsOf(line) {
  const names = [];
  PRODUCTS.forEach(function (p) { if (p.line === line && !names.includes(p.brand)) names.push(p.brand); });
  return names;
}

function renderHome() {
  if (!$('track')) return;

  let list;
  if (state.tab === 'new') {
    list = PRODUCTS.filter(function (p) { return p.line === 'hair'; });
  } else {
    list = brandsOf('skin').concat(brandsOf('hair')).map(function (b) {
      return PRODUCTS.find(function (p) { return p.brand === b && hasImg(p); });
    }).filter(Boolean);
  }
  $('track').innerHTML = list.map(card).join('');

  const text = 'Your skin and hair deserve the best care ★ Natural Korean beauty ★';
  $('marquee').innerHTML = ('<span>' + text + '</span>').repeat(12);

  // The small price tag on the hero image
  const floatPrice = document.querySelector('.float-card b');
  if (floatPrice) floatPrice.textContent = money(byId(1).price);
}

document.querySelectorAll('.tab').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    state.tab = btn.dataset.tab;
    renderHome();
    $('track').scrollLeft = 0;
  });
});
if ($('prevBtn') && $('nextBtn')) {
  $('prevBtn').addEventListener('click', function () { $('track').scrollBy({ left: -$('track').clientWidth * 0.8, behavior: 'smooth' }); });
  $('nextBtn').addEventListener('click', function () { $('track').scrollBy({ left: $('track').clientWidth * 0.8, behavior: 'smooth' }); });
}

// Navigation
const PAGE = document.body.dataset.page || 'home';
const PAGE_FILES = { home: 'index.html', skin: 'skincare.html', hair: 'haircare.html', about: 'about.html', contact: 'contact.html', account: 'account.html' };
const tabs = document.querySelectorAll('.nav-tabs li');

document.querySelectorAll('[data-link]').forEach(function (el) {
  el.addEventListener('click', function () { location.href = PAGE_FILES[el.dataset.link]; });
});

// Search (navbar): opens the page that has matching products
function doSearch() {
  const q = $('navSearch').value.trim();
  if (q === '') return;
  const low = q.toLowerCase();
  const found = function (line) {
    return PRODUCTS.some(function (p) { return p.line === line && searchOf(p).includes(low); });
  };
  const file = !found('skin') && found('hair') ? PAGE_FILES.hair : PAGE_FILES.skin;
  location.href = file + '?q=' + encodeURIComponent(q);
}
$('navSearchBtn').addEventListener('click', doSearch);
$('navSearch').addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(); });

// Cart and favorites
function updateBadges() {
  $('cartCount').textContent = state.cart.reduce(function (sum, i) { return sum + i.qty; }, 0);
  $('favCount').textContent = state.favs.length;
  saveState();
}

function syncHearts() {
  document.querySelectorAll('[data-fav]').forEach(function (b) {
    if (b.classList.contains('mini')) return;
    b.classList.toggle('on', isFav(Number(b.dataset.fav)));
  });
}

function toggleFav(id) {
  const i = state.favs.indexOf(id);
  if (i > -1) { state.favs.splice(i, 1); toast(t('toastFavOff')); }
  else { state.favs.push(id); toast(t('toastFav')); }
  updateBadges();
  syncHearts();
  if ($('overlay').classList.contains('open') && state.drawer === 'fav') renderDrawer();
}

function addToCart(id) {
  const item = state.cart.find(function (i) { return i.id === id; });
  if (item) item.qty++; else state.cart.push({ id: id, qty: 1 });
  updateBadges();
  toast(t('toastAdd'));
}

function moveToCart(id) {
  const item = state.cart.find(function (i) { return i.id === id; });
  if (item) item.qty++; else state.cart.push({ id: id, qty: 1 });
  state.favs = state.favs.filter(function (f) { return f !== id; });
  updateBadges();
  syncHearts();
  renderDrawer();
  toast(t('toastMove'));
}

function changeQty(id, delta) {
  const item = state.cart.find(function (i) { return i.id === id; });
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) state.cart = state.cart.filter(function (i) { return i.id !== id; });
  updateBadges();
  renderDrawer();
}

function cartTotal() {
  return state.cart.reduce(function (sum, i) { return sum + byId(i.id).price * i.qty; }, 0);
}

function openDrawer(which) { state.drawer = which; renderDrawer(); $('overlay').classList.add('open'); }

function itemThumb(p) { return '<div class="item-img">' + (hasImg(p) ? '<img src="' + p.img + '" alt="">' : esc(p.brand.slice(0, 2))) + '</div>'; }

function renderDrawer() {
  const body = $('drawerBody'), foot = $('drawerFoot');
  if (state.drawer === 'fav') {
    $('drawerTitle').textContent = t('favs') + ' (' + state.favs.length + ')';
    foot.innerHTML = '';
    body.innerHTML = state.favs.length ? state.favs.map(function (id) {
      const p = byId(id);
      return '<div class="item">' + itemThumb(p) + '<div class="item-info"><b>' + esc(p.name) + '</b>' + money(p.price) +
        '<div class="qty"><button class="mini" data-move="' + id + '">' + t('toCart') + '</button><button class="mini" data-unfav="' + id + '">' + t('remove') + '</button></div></div></div>';
    }).join('') : '<p class="muted center">' + t('emptyFav') + '</p>';
    return;
  }
  $('drawerTitle').textContent = t('cart') + ' (' + state.cart.reduce(function (s, i) { return s + i.qty; }, 0) + ')';
  if (state.cart.length === 0) { body.innerHTML = '<p class="muted center">' + t('emptyCart') + '</p>'; foot.innerHTML = ''; return; }
  body.innerHTML = state.cart.map(function (i) {
    const p = byId(i.id);
    return '<div class="item">' + itemThumb(p) + '<div class="item-info"><b>' + esc(p.name) + '</b>' + money(p.price * i.qty) +
      '<div class="qty"><button data-qty="' + i.id + ':-1" aria-label="Decrease">-</button><span>' + i.qty + '</span><button data-qty="' + i.id + ':1" aria-label="Increase">+</button></div></div></div>';
  }).join('');
  foot.innerHTML = '<div class="total-row"><span>' + t('total') + ':</span><span>' + money(cartTotal()) + '</span></div>' +
    '<button class="btn-dark btn-block" id="checkoutBtn">' + t('checkout') + '</button>';
}

$('cartBtn').addEventListener('click', function () { openDrawer('cart'); });
$('favBtn').addEventListener('click', function () { openDrawer('fav'); });

// Product details (home page window)
function openDetails(id) {
  const p = byId(id);
  $('modalBody').innerHTML =
    '<button class="close-btn" data-close="modal" aria-label="Close">✕</button>' +
    '<div class="detail"><div class="detail-img">' + (hasImg(p) ? '<img src="' + p.img + '" alt="' + esc(p.name) + '">' : '<div class="no-img">' + esc(p.brand.slice(0, 2)) + '</div>') + '</div>' +
    '<div><span class="card-brand">' + esc(p.brand) + ' · #' + p.id + '</span><h2>' + esc(p.name) + '</h2>' +
    '<p class="muted" dir="ltr" style="text-align:start">' + esc(p.description) + '</p>' +
    '<div class="pill"><b>' + t('ingredients') + '</b> ' + esc(p.ingredients) + '</div>' +
    '<div class="pill"><b>' + t('suggested') + '</b> ' + esc(typeOf(p)) + '</div>' +
    '<div class="pill" style="font-size:.8rem">' + t('priceNote') + '</div>' +
    '<div class="card-row" style="margin-top:16px"><b style="font-size:1.3rem">' + money(p.price) + '</b>' +
    '<button class="btn-dark" data-add="' + p.id + '" data-closeafter="modal">' + t('add') + '</button></div></div></div>';
  $('modal').classList.add('open');
}

// Checkout
function shippingFor(gov) {
  if (!gov) return 0;
  if (UNSUPPORTED_GOVS.includes(gov)) return null;
  if (['Cairo', 'Giza', 'Qalyubia'].includes(gov)) return 50;
  if (['Monufia', 'Gharbia', 'Dakahlia', 'Kafr El Sheikh', 'Beheira', 'Damietta', 'Sharqia'].includes(gov)) return 85;
  return 120;
}

function subtotalEgp() { return Math.round(cartTotal() * EGP_RATE); }

function openCheckout() {
  if (state.cart.length === 0) return;
  $('overlay').classList.remove('open');

  const govOptions = '<option value="">' + t('pickGov') + '</option>' + Object.keys(GOV_MAP).map(function (g) {
    return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
  }).join('');

  $('checkoutBody').innerHTML =
    '<div id="coForm">' +
    '<button class="close-btn" data-close="checkout" aria-label="Close">✕</button>' +
    '<h2 class="page-title" style="margin-top:0">' + t('coTitle') + '</h2>' +
    '<div class="sum"><b>' + t('coSum') + '</b><div id="coItems"></div><hr>' +
      '<div class="price-line"><span>' + t('itemsTotal') + '</span><b id="coSub"></b></div>' +
      '<div class="price-line"><span>' + t('shipping') + '</span><b id="coShip"></b></div><hr>' +
      '<div class="price-line total-line"><span>' + t('total') + '</span><b id="coTotal"></b></div></div>' +
    '<div class="form-grid">' +
      '<div><label for="coName">' + t('name') + '</label><input id="coName" autocomplete="name" placeholder="Enter your name"><div class="err" id="coNameErr"></div></div>' +
      '<div><label for="coPhone">' + t('phone') + '</label><input id="coPhone" type="tel" dir="ltr" autocomplete="tel" placeholder="01xxxxxxxxx"></div>' +
      '<div><label for="coGov">' + t('gov') + '</label><select id="coGov">' + govOptions + '</select></div>' +
      '<div><label for="coArea">' + t('area') + '</label><select id="coArea"><option value="">' + t('pickArea') + '</option></select></div>' +
      '<div class="full"><div class="err" id="coGovErr"></div></div>' +
      '<div class="full"><label for="coAddr">' + t('address') + '</label><textarea id="coAddr" rows="3" placeholder="Street, building, floor, landmark"></textarea></div>' +
    '</div>' +
    '<div class="err" id="coErr"></div>' +
    '<button class="btn-dark btn-block" id="coConfirm" style="margin-top:12px">' + t('confirm') + '</button>' +
    '</div>';

  renderOrderItems();
  refreshTotals();
  $('checkout').classList.add('open');
}

function renderOrderItems() {
  $('coItems').innerHTML = state.cart.map(function (i) {
    const p = byId(i.id);
    return '<div><span dir="ltr">' + esc(p.name) + ' × ' + i.qty + '</span><span>' + money(p.price * i.qty) + '</span></div>';
  }).join('');
}

// Fills the area list and the totals for the chosen governorate
function refreshTotals() {
  const gov = $('coGov').value;
  const sub = subtotalEgp();
  const ship = shippingFor(gov);

  renderOrderItems();
  $('coSub').textContent = moneyEgp(sub);

  if (ship === null) {
    $('coGovErr').textContent = t('noDelivery');
    $('coShip').textContent = 'N/A';
    $('coTotal').textContent = moneyEgp(sub);
    $('coConfirm').disabled = true;
  } else {
    $('coGovErr').textContent = '';
    $('coShip').textContent = moneyEgp(ship);
    $('coTotal').textContent = moneyEgp(sub + ship);
    $('coConfirm').disabled = false;
  }
}

function fillAreas() {
  const areas = GOV_MAP[$('coGov').value] || [];
  $('coArea').innerHTML = '<option value="">' + t('pickArea') + '</option>' + areas.map(function (a) {
    return '<option value="' + esc(a) + '">' + esc(a) + '</option>';
  }).join('');
  refreshTotals();
}

function checkName() {
  const val = $('coName').value.trim();
  if (val.length === 0) { $('coNameErr').textContent = ''; return true; }
  if (val.length < 2) { $('coNameErr').textContent = t('badName'); return false; }
  $('coNameErr').textContent = '';
  return true;
}

async function confirmOrder() {
  const v = function (id) { return $(id).value.trim(); };
  const name = v('coName'), phone = v('coPhone'), gov = v('coGov'), area = v('coArea'), addr = v('coAddr');

  if (UNSUPPORTED_GOVS.includes(gov)) { $('coErr').textContent = t('noDelivery'); return; }
  if (name.length < 2) { $('coNameErr').textContent = t('badName'); return; }
  if (!phone || !gov || !area || !addr) { $('coErr').textContent = t('errReq'); return; }
  $('coErr').textContent = '';

  const orderNum = 'KG-' + String(Math.floor(100000 + Math.random() * 900000));
  const sub = subtotalEgp();
  const ship = shippingFor(gov) || 0;

  const itemLines = state.cart.map(function (i) {
    const p = byId(i.id);
    return '- ' + p.name + ' × ' + i.qty + ' (' + plainEgp(Math.round(p.price * i.qty * EGP_RATE)) + ')';
  }).join('\n');

  const summary =
    'Ordered items:\n' + itemLines + '\n\n' +
    'Order number: ' + orderNum + '\n' +
    'Shipping: ' + plainEgp(ship) + '\n' +
    'Total: ' + plainEgp(sub + ship) + '\n' +
    'Name: ' + name + '\n' +
    'Phone: ' + phone + '\n' +
    'Location: ' + gov + ' - ' + area + '\n' +
    'Address: ' + addr;

  if (BOT_TOKEN && CHAT_ID) {
    try {
      await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT_ID, text: summary })
      });
    } catch (err) {}
  }

  window.lastOrder = summary;
  state.cart = [];
  updateBadges();

  $('checkoutBody').innerHTML =
    '<button class="close-btn" data-close="checkout" aria-label="Close">✕</button>' +
    '<h2 class="page-title" style="margin-top:0">' + t('ready') + '</h2><p class="muted">' + t('orderNo') + ': <b>' + orderNum + '</b></p>' +
    '<pre class="order">' + esc(summary) + '</pre>' +
    '<div class="loc-btns"><button id="copyOrder">' + t('copy') + '</button><button data-close="checkout">' + t('close') + '</button></div>';
}

// Clicks on buttons that are created by JavaScript
document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-open],[data-fav],[data-add],[data-move],[data-unfav],[data-qty],[data-close],#checkoutBtn,#coConfirm,#copyOrder');
  if (!el) {
    if (e.target === $('overlay')) $('overlay').classList.remove('open');
    if ($('modal') && e.target === $('modal')) $('modal').classList.remove('open');
    if (e.target === $('checkout')) $('checkout').classList.remove('open');
    return;
  }
  if (el.dataset.fav)  { e.stopPropagation(); toggleFav(Number(el.dataset.fav)); return; }
  if (el.dataset.unfav) { toggleFav(Number(el.dataset.unfav)); return; }
  if (el.dataset.move) { moveToCart(Number(el.dataset.move)); return; }
  if (el.dataset.add)  { addToCart(Number(el.dataset.add)); if (el.dataset.closeafter) $(el.dataset.closeafter).classList.remove('open'); return; }
  if (el.dataset.open) { openDetails(Number(el.dataset.open)); return; }
  if (el.dataset.qty)  { const parts = el.dataset.qty.split(':'); changeQty(Number(parts[0]), Number(parts[1])); return; }
  if (el.dataset.close) { $(el.dataset.close).classList.remove('open'); return; }
  if (el.id === 'checkoutBtn') openCheckout();
  if (el.id === 'coConfirm') confirmOrder();
  if (el.id === 'copyOrder') { navigator.clipboard.writeText(window.lastOrder).then(function () { toast(t('copied')); }); }
});

document.addEventListener('change', function (e) { if (e.target.id === 'coGov') fillAreas(); });
document.addEventListener('input', function (e) { if (e.target.id === 'coName') checkName(); });

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  ['overlay', 'modal', 'checkout'].forEach(function (id) { if ($(id)) $(id).classList.remove('open'); });
});

// Newsletter
if ($('newsletterBtn')) {
  $('newsletterBtn').addEventListener('click', function () {
    const mail = $('newsletterMail').value.trim();
    if (!EMAIL_PATTERN.test(mail)) { toast(t('badMail')); return; }
    $('newsletterMail').value = '';
    toast(t('thanks'));
  });
}

// Before / after slider (Beer Slider library)
if ($('baSlider') && window.BeerSlider) {
  new BeerSlider($('baSlider'), { start: 50 });
}

// Review cards: click animation
document.querySelectorAll('.review').forEach(function (card) {
  card.setAttribute('tabindex', '0');
  card.setAttribute('role', 'button');

  function play() {
    card.classList.toggle('active');
    card.classList.remove('pop');
    void card.offsetWidth;
    card.classList.add('pop');
  }
  card.addEventListener('click', play);
  card.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); }
  });
  card.addEventListener('animationend', function (e) {
    if (e.target === card) card.classList.remove('pop');
  });
});

// Reviews slider arrows
(function () {
  const track = $('rvTrack'), prev = $('rvPrev'), next = $('rvNext');
  if (!track || !prev || !next) return;

  function perView() { return window.matchMedia('(max-width: 640px)').matches ? 1 : 2; }
  function step() {
    const card = track.querySelector('.review');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return (card.offsetWidth + gap) * perView();
  }
  function update() {
    const max = track.scrollWidth - track.clientWidth;
    const rtl = getComputedStyle(track).direction === 'rtl';
    const x = track.scrollLeft;
    prev.disabled = x <= (rtl ? -max : 0) + 2;
    next.disabled = x >= (rtl ? 0 : max) - 2;
  }
  prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
  next.addEventListener('click', function () { track.scrollBy({ left:  step(), behavior: 'smooth' }); });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

// The Log In / Sign Up form logic lives entirely in login.js (account.html only)

// Start
applyTheme(html.getAttribute('data-theme') || 'light');
setCurrency(state.currency);

(function () {
  const u = KGlowAuth.currentUser();
  if ($('navAccount') && u) $('navAccount').textContent = 'Hi, ' + String(u.name).split(' ')[0];
  if ($('authCta')) $('authCta').hidden = !!u;
})();

tabs.forEach(function (li) { li.classList.toggle('active', li.dataset.link === PAGE); });

renderHome();
updateBadges();

// Back to top button (all pages)
(function () {
  const btn = $('backToTop');
  if (!btn) return;

  function update() {
    if (window.scrollY > 300) {
      btn.classList.replace('invisible', 'visible');
    } else {
      btn.classList.replace('visible', 'invisible');
    }
  }

  window.addEventListener('scroll', update, { passive: true });
  btn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  update();
})();



/* الكاردين للمنتجات */
(function () {
  const tiles = document.querySelectorAll('.tiles .tile');
  if (!tiles.length) return;
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05 });
  tiles.forEach(function (tile) { observer.observe(tile); });
})();