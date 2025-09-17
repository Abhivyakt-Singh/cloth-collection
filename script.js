// If fetch('data.json') is blocked because you're opening file://, the code falls back to the embeddedData below.
// const embeddedData = [ ... ];

// DOM elements
const grid = document.getElementById('grid');
const searchEl = document.getElementById('search');
const categoryEl = document.getElementById('category');
const sortEl = document.getElementById('sort');
const yearEl = document.getElementById('year');

yearEl.textContent = new Date().getFullYear();

let products = [];
let wishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");

async function loadData(){
  try{
    const resp = await fetch('data.json');
    if(!resp.ok) throw new Error('Network response not ok');
    products = await resp.json();
  }catch(err){
    console.warn('Could not load data.json, using embedded data. Serve via local server for fetch to work.', err);
    products = embeddedData;
  }
  populateCategoryFilter();
  renderGrid(products);
}

function populateCategoryFilter(){
  const cats = Array.from(new Set(products.map(p => p.category))).sort();
  cats.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    categoryEl.appendChild(opt);
  });
}

function renderGrid(list){
  grid.innerHTML = '';
  if(!list.length){
    grid.innerHTML = `<div style="padding:24px;background:transparent;border-radius:12px;">No products found.</div>`;
    return;
  }
  list.forEach(p => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="imgwrap">
        <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">
        <span class="heart ${wishlist.includes(p.id) ? "active" : ""}" data-id="${p.id}">&#10084;</span>
      </div>
      <h3>${escapeHtml(p.name)}</h3>
      <p class="desc">${escapeHtml(p.description)}</p>
      <div class="meta">
        <div class="price">₹${numberWithCommas(p.price)}</div>
        <div class="cat" style="font-size:0.85rem;color:#2f5b3f">${escapeHtml(p.category)}</div>
      </div>
      <div class="btn-row">
        <button class="btn" data-id="${p.id}" onclick="viewProduct(${p.id})">View</button>
        <button class="btn primary" data-id="${p.id}" onclick="addToCart(${p.id})">Add to cart</button>
      </div>
    `;
    // heart button click
    card.querySelector(".heart").addEventListener("click", e=>{
      e.stopPropagation();
      toggleWishlist(p.id, e.target);
    });
    grid.appendChild(card);
  });
}

// helpers
function escapeHtml(str){ return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s])); }
function numberWithCommas(x){ return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

// Wishlist toggle
function toggleWishlist(id, el){
  if(wishlist.includes(id)){
    wishlist = wishlist.filter(x => x !== id);
    el.classList.remove("active");
  } else {
    wishlist.push(id);
    el.classList.add("active");
  }
  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  console.log("Wishlist:", wishlist);
}

// Modal Setup
const modal = document.createElement("div");
modal.id = "product-modal";
modal.className = "modal";
modal.innerHTML = `
  <div class="modal-content">
    <span id="close-modal" class="close">&times;</span>
    <img id="modal-img" src="" alt="Product Image">
    <h2 id="modal-name"></h2>
    <p id="modal-desc"></p>
    <p><strong>Category:</strong> <span id="modal-category"></span></p>
    <p><strong>Price:</strong> ₹<span id="modal-price"></span></p>
    <p><strong>Rating:</strong> ⭐ <span id="modal-rating"></span>/5</p>
    <button id="buy-btn" class="btn primary">Buy Now</button>
  </div>
`;
document.body.appendChild(modal);

const modalImg = modal.querySelector("#modal-img");
const modalName = modal.querySelector("#modal-name");
const modalDesc = modal.querySelector("#modal-desc");
const modalCategory = modal.querySelector("#modal-category");
const modalPrice = modal.querySelector("#modal-price");
const modalRating = modal.querySelector("#modal-rating");
const closeModal = modal.querySelector("#close-modal");
const buyBtn = modal.querySelector("#buy-btn");

// View product in modal
window.viewProduct = function(id){
  const p = products.find(x => x.id === id);
  if(!p) return alert('Product not found');

  modal.style.display = "block";
  modalImg.src = p.image;
  modalName.textContent = p.name;
  modalDesc.textContent = p.description;
  modalCategory.textContent = p.category;
  modalPrice.textContent = numberWithCommas(p.price);
  modalRating.textContent = (p.rating || 4.5); // default rating if not present

  buyBtn.onclick = () => {
    alert(`Buying ${p.name} for ₹${p.price}`);
  };
};

closeModal.onclick = () => modal.style.display = "none";
window.addEventListener("click", e => { if(e.target === modal) modal.style.display="none"; });

// Add to cart
window.addToCart = function(id){
  const p = products.find(x => x.id === id);
  if(!p) return;
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  cart.push({...p, qty:1});
  localStorage.setItem('cart', JSON.stringify(cart));
  alert(`${p.name} added to cart`);
};

// filters
function filterAndRender(){
  const q = searchEl.value.trim().toLowerCase();
  const cat = categoryEl.value;
  const sort = sortEl.value;

  let filtered = products.filter(p => {
    const matchesQuery = p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    const matchesCat = (cat === 'all') || p.category === cat;
    return matchesQuery && matchesCat;
  });

  if(sort === 'price-asc') filtered.sort((a,b)=> a.price - b.price);
  else if(sort === 'price-desc') filtered.sort((a,b)=> b.price - a.price);
  else if(sort === 'name-asc') filtered.sort((a,b)=> a.name.localeCompare(b.name));

  renderGrid(filtered);
}

searchEl.addEventListener('input', debounce(filterAndRender, 220));
categoryEl.addEventListener('change', filterAndRender);
sortEl.addEventListener('change', filterAndRender);

function debounce(fn, ms){
  let t;
  return (...args)=>{ clearTimeout(t); t = setTimeout(()=>fn(...args), ms); };
}

loadData();
