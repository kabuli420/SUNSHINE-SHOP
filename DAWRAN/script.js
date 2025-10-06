/* Sunshine Shop - main JS
   - dynamic products
   - add modal form
   - localStorage persistence
   - multilingual UI for title/labels
   - music toggle
*/

// DOM
const productsContainer = document.getElementById('productsContainer');
const openAdd = document.getElementById('openAdd');
const modal = document.getElementById('modal');
const closeModal = document.getElementById('closeModal') || null;
const addForm = document.getElementById('addForm') || null;
const bgAudio = document.getElementById('bgAudio') || null;
const musicToggle = document.getElementById('musicToggle');
const toast = document.getElementById('toast');

// storage key
const STORAGE_KEY = 'sunshine_products_v1';

// app state
let products = loadProducts();
let audioPlaying = false;
let currentLang = 'fa'; // default

// init
renderProducts();
wireUI();

// ---------- functions ----------
function wireUI(){
  // open modal button
  openAdd && openAdd.addEventListener('click', () => showModal());

  // modal close elements (generated safe)
  document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'closeModal') hideModal();
    if (e.target && e.target.id === 'cancelAdd') hideModal();
  });

  // form submit (delegated)
  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'addForm') {
      e.preventDefault();
      handleAddFromForm();
    }
  });

  // language buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.lang);
    });
  });

  // music toggle
  musicToggle && musicToggle.addEventListener('click', () => {
    toggleMusic();
  });

  // close modal via ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideModal();
  });
}

function showModal(){
  // create modal inner HTML only once (safer than inline HTML in page)
  if (!document.getElementById('addForm')) {
    modal.innerHTML = `
      <div class="modal-content" role="dialog" aria-modal="true">
        <button id="closeModal" class="close" aria-label="close">✖</button>
        <h2 id="modalTitle">افزودن اسکریپت جدید</h2>
        <form id="addForm">
          <label>نام اسکریپت
            <input id="scriptName" required />
          </label>
          <label>قیمت (EUR)
            <input id="scriptPrice" type="number" min="0" step="0.01" required />
          </label>
          <label>توضیحات
            <textarea id="scriptDesc" rows="3"></textarea>
          </label>
          <label>کد (اختیاری)
            <textarea id="scriptCode" rows="4" placeholder="// optional"></textarea>
          </label>
          <div class="form-actions">
            <button type="submit" class="primary">ثبت</button>
            <button type="button" id="cancelAdd">انصراف</button>
          </div>
        </form>
      </div>
    `;
  }
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
  // focus first input
  const first = document.getElementById('scriptName');
  first && first.focus();
}

function hideModal(){
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden','true');
}

function handleAddFromForm(){
  const name = document.getElementById('scriptName').value.trim();
  const price = parseFloat(document.getElementById('scriptPrice').value);
  const desc = document.getElementById('scriptDesc').value.trim();
  const code = document.getElementById('scriptCode').value.trim();

  if (!name || isNaN(price)) {
    showToast('نام و قیمت معتبر باید وارد شوند.');
    return;
  }

  const id = Date.now().toString(36);
  const item = { id, name, price: Number(price.toFixed(2)), desc, code };
  products.push(item);
  saveProducts();
  renderProducts();
  hideModal();
  showToast('محصول با موفقیت اضافه شد ✅');
}

function renderProducts(){
  productsContainer.innerHTML = '';
  if (!products.length) {
    productsContainer.innerHTML = `<p style="color:var(--muted); padding:30px">لیست محصول خالی است — روی ➕ کلیک کنید و محصول اضافه نمایید.</p>`;
    return;
  }
  products.forEach(p => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <h3>${escapeHtml(p.name)}</h3>
      <p class="desc">${escapeHtml(p.desc || '')}</p>
      <div class="price">💶 ${formatPrice(p.price)} EUR</div>
      <div class="card-actions">
        <button class="buy" data-id="${p.id}">خرید (PayPal)</button>
        <button class="buy-card" data-id="${p.id}">خرید با کارت</button>
        <button class="del" data-id="${p.id}">حذف</button>
      </div>
    `;
    productsContainer.appendChild(card);
  });

  // wire card buttons
  document.querySelectorAll('.buy').forEach(b => b.onclick = (e) => buyHandler(e.target.dataset.id, 'paypal'));
  document.querySelectorAll('.buy-card').forEach(b => b.onclick = (e) => buyHandler(e.target.dataset.id, 'card'));
  document.querySelectorAll('.del').forEach(b => b.onclick = (e) => {
    const id = e.target.dataset.id;
    products = products.filter(x => x.id !== id);
    saveProducts(); renderProducts(); showToast('محصول حذف شد');
  });
}

function buyHandler(id, method){
  const item = products.find(p => p.id === id);
  if (!item) return showToast('محصول پیدا نشد');
  if (method === 'paypal') {
    // demo: open paypal homepage (in real: integrate PayPal checkout)
    window.open('https://www.paypal.com', '_blank');
    showToast(`در حال انتقال به PayPal برای خرید ${item.name}`);
  } else {
    // simulate card flow
    showToast(`پرداخت با کارت برای ${item.name} (شبیه‌سازی)`);
    setTimeout(()=> alert(`پرداخت شما برای ${item.name} به مبلغ ${formatPrice(item.price)}€ ثبت شد.`), 300);
  }
}

// === helper: storage ===
function loadProducts(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}
function saveProducts(){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(products)); } catch(e){}
}
function formatPrice(v){ return Number(v).toLocaleString(undefined, {minimumFractionDigits: v%1?2:0}); }

// === music toggling ===
function toggleMusic(){
  if (!bgAudio) return;
  if (!audioPlaying) {
    bgAudio.volume = 0.45;
    bgAudio.play().catch(()=> showToast('مرورگر اجازه پخش خودکار نداد — دکمه را فشار دهید'));
    audioPlaying = true;
    musicToggle && (musicToggle.textContent = '⏸');
  } else {
    bgAudio.pause();
    audioPlaying = false;
    musicToggle && (musicToggle.textContent = '🎵');
  }
}

// attach to top-level controls (in index.html musicToggle id is musicToggle)
const musicToggleBtn = document.getElementById('musicToggle');
musicToggleBtn && musicToggleBtn.addEventListener('click', () => toggleMusic());

// small toast
function showToast(msg, time = 3000){
  if (!toast) return alert(msg);
  toast.classList.remove('hidden'); toast.textContent = msg;
  setTimeout(()=> toast.classList.add('hidden'), time);
}

// small utility: escape html to avoid injection in name/desc
function escapeHtml(s = ''){
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

// initial lang set (optional)
setTimeout(()=> setLang('fa'), 10);

// export setLang for header buttons
function setLang(lang){
  currentLang = lang;
  const title = document.getElementById('title');
  const subtitle = document.getElementById('subtitle');
  const modalTitle = document.getElementById('modalTitle');
  if (lang === 'fa') {
    title.innerText = 'به Sunshine Shop خوش آمدید 🌞';
    subtitle.innerText = 'فروش اسکریپت‌های FiveM — محصولات خود را اضافه کنید و شروع به فروش کنید.';
    modalTitle && (modalTitle.innerText = 'افزودن اسکریپت جدید');
    document.documentElement.lang = 'fa';
  } else if (lang === 'en') {
    title.innerText = 'Welcome to Sunshine Shop 😎';
    subtitle.innerText = 'Sell your FiveM scripts — add products and start selling.';
    modalTitle && (modalTitle.innerText = 'Add New Script');
    document.documentElement.lang = 'en';
  } else if (lang === 'de') {
    title.innerText = 'Willkommen im Sunshine Shop 😎';
    subtitle.innerText = 'Verkaufe deine FiveM-Skripte — Produkte hinzufügen und loslegen.';
    modalTitle && (modalTitle.innerText = 'Neues Skript hinzufügen');
    document.documentElement.lang = 'de';
  }
  showToast('زبان تغییر کرد');
}