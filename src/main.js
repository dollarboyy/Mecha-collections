import './style.css'
import { initializeApp } from "firebase/app"
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "firebase/auth"
import { getFirestore, collection, addDoc, getDocs, getDoc, doc, query, where, orderBy, updateDoc, deleteDoc } from "firebase/firestore"

// --- FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const provider = new GoogleAuthProvider()
const ALLOWED_EMAIL = import.meta.env.VITE_ALLOWED_EMAIL

let products = [
  { id: 1, name: "Red Satin Slip Dress", price: 3500, oldPrice: 4500, cat: "women", img: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600&q=80" },
  { id: 2, name: "Oversized Brown Blazer", price: 4800, oldPrice: 6000, cat: "women", img: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=600&q=80" },
  { id: 3, name: "Classic brown Sneakers", price: 4200, oldPrice: 5500, cat: "men", img: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=80" },
  { id: 4, name: "Luxury Leather Jacket", price: 8500, oldPrice: 10500, cat: "men", img: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80" },
  { id: 5, name: "Pleated Jumpsuit", price: 2800, oldPrice: 3500, cat: "women", img: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=600&q=80" },
  { id: 6, name: "Premium Hoodie - Beige", price: 3200, oldPrice: 4000, cat: "men", img: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80" },
  { id: 7, name: "Elegant Evening Gown", price: 6800, oldPrice: 8500, cat: "women", img: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=80" },
  { id: 8, name: "Slim Fit Denim Jeans", price: 3000, oldPrice: 3800, cat: "men", img: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80" },
  { id: 9, name: "Luxury Leather Handbag", price: 5200, oldPrice: 6500, cat: "women", img: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&q=80" },
  { id: 10, name: "Classic Watch", price: 6500, oldPrice: 8000, cat: "men", img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80" },
  { id: 11, name: "Designer Sunglasses", price: 2200, oldPrice: 3000, cat: "women", img: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&q=80" },
  { id: 12, name: "Elegant High Heels", price: 4500, oldPrice: 5800, cat: "women", img: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&q=80" },
]

// Load Admin products from Firestore
async function loadFirestoreProducts() {
  try {
    const snap = await getDocs(collection(db, "products"))
    let firestoreProducts = []
    snap.forEach(d => {
      firestoreProducts.push({ id: d.id, ...d.data() })
    })
    if (firestoreProducts.length > 0) {
      const hardcoded = products.filter(p => typeof p.id === 'number')
      products = [...firestoreProducts, ...hardcoded]
      render()
      updateCategoryCounts()
    }
  } catch(e) { console.log("Firestore load error", e.message) }
}
loadFirestoreProducts()

const WHATSAPP_NUMBER = "254782287933"

let cart = JSON.parse(localStorage.getItem('mecha-cart') || '[]')
let currentCat = 'all'
let currentSearch = ''

window.filterProducts = (cat) => {
  currentCat = cat
  render()
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.className = "filter-btn border border-white/20 px-4 py-2 rounded-full text-sm"
  })
  event.target.className = "filter-btn bg-gold text-black px-4 py-2 rounded-full text-sm font-bold"
}

window.searchProducts = (text) => {
  currentSearch = text.toLowerCase()
  render()
}

function render() {
  const grid = document.getElementById('products-grid')
  let list = products.filter(p => {
    if (currentCat === 'all') return true
    if (currentCat === 'shoes') return p.cat === 'shoes' || /heel|sneaker|shoe|boot/i.test(p.name)
    if (currentCat === 'accessories') return p.cat === 'accessories' || /watch|handbag|bag|sunglass/i.test(p.name)
    if (currentCat === 'women') return p.cat === 'women' || p.cat === 'unisex'
    if (currentCat === 'men') return p.cat === 'men' || p.cat === 'unisex'
    return p.cat === currentCat
  })
  if (currentSearch) list = list.filter(p => p.name.toLowerCase().includes(currentSearch))
  if (list.length === 0) {
    grid.innerHTML = `<p class="col-span-full text-center text-gray-400 py-10">No results</p>`
    return
  }
  grid.innerHTML = list.map(p => {
  const imgs = p.images || (p.img ? [p.img] : [])
   const firstImg = imgs[0] || ""
   return `
    <div class="bg-charcoal rounded-2xl overflow-hidden border border-white/10 group">
      <div class="aspect-[3/4] overflow-hidden cursor-pointer relative" onclick="openProduct('${p.id}')">
        <img id="card-${p.id}" src="${firstImg}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        ${imgs.length > 1 ? `<span class="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">${imgs.length} photos</span>` : ''}
      </div>
      <div class="p-4">
        <p class="text-[11px] tracking-widest text-gold uppercase">${p.cat} • New</p>
        <h3 class="font-semibold mt-1 leading-tight">${p.name}</h3>
        <div class="flex items-center gap-2 mt-2">
          <span class="font-bold text-gold">KSh ${Number(p.price).toLocaleString()}</span>
          ${p.oldPrice ? `<span class="line-through text-gray-500 text-sm">KSh ${Number(p.oldPrice).toLocaleString()}</span>` : ''}
        </div>
        <button onclick="addToCart('${p.id}')" class="w-full mt-3 bg-white text-black py-2.5 rounded-full text-sm font-bold hover:bg-gold transition">Add to Cart</button>
      </div>
    </div>
  `}).join('')

  // Auto slideshow for cards with multiple images
  list.forEach(p => {
    const imgs = p.images || (p.img ? [p.img] : [])
    if (imgs.length <= 1) return
    let idx = 0
    setInterval(() => {
      const el = document.getElementById(`card-${p.id}`)
      if (!el) return
      idx = (idx + 1) % imgs.length
      el.src = imgs[idx]
    }, 2500)
  })
}


function saveCart() {
  localStorage.setItem('mecha-cart', JSON.stringify(cart))
  updateCartUI()
}

window.addToCartWithOptions = () => {
  const p = modalProduct
  if (!p) return
  const key = `${p.id}_${selectedSize}_${selectedColor}`
  const existing = cart.find(i => i.key === key)
  if (existing) existing.qty += modalQty
  else cart.push({ key, id: p.id, name: p.name, price: Number(p.price), img: modalImages[modalIndex] || p.img, size: selectedSize, color: selectedColor, qty: modalQty, sizes: p.sizes || [], colors: p.colors || [] })
  saveCart()
  closeProduct()
  toggleCart(true)
}

// Old card button — uses defaults (first size/color, qty 1)
window.addToCart = function(id) {
  let p = products.find(x => String(x.id) === String(id))
  if (!p) return alert("Product not found: " + id)
  modalProduct = p
  modalImages = p.images || (p.img ? [p.img] : [])
  modalIndex = 0
  selectedSize = (p.sizes || [])[0] || ""
  selectedColor = (p.colors || [])[0] || ""
  modalQty = 1
  addToCartWithOptions()
}

window.getItemKey = (c) => c.key || `${c.id}_${c.size || ''}_${c.color || ''}`

window.changeQty = (key, d) => {
  const item = cart.find(i => getItemKey(i) === key)
  if (!item) return
  item.qty += d
  if (item.qty <= 0) cart = cart.filter(i => getItemKey(i) !== key)
  // fix old item so it works next time
  if (!item.key) item.key = getItemKey(item)
  saveCart()
}

window.changeCartVariant = (key, field, value) => {
  const item = cart.find(i => getItemKey(i) === key)
  if (!item) return
  item[field] = value
  if (field === 'color') {
    const p = products.find(x => String(x.id) === String(item.id))
    const idx = (p?.colors || []).indexOf(value)
    if (p && p.images && idx >= 0) item.img = p.images[idx]
  }
  const newKey = `${item.id}_${item.size || ''}_${item.color || ''}`
  const dup = cart.find(i => getItemKey(i) === newKey && getItemKey(i) !== key)
  if (dup) { dup.qty += item.qty; cart = cart.filter(i => getItemKey(i) !== key) }
  else item.key = newKey
  saveCart()
}

window.removeFromCart = (keyOrIndex) => {
  if (typeof keyOrIndex === 'string' && keyOrIndex.includes('_')) {
    cart = cart.filter(i => getItemKey(i) !== keyOrIndex)
  } else {
    cart.splice(keyOrIndex, 1)
  }
  saveCart()
}

window.clearCart = () => {
  cart = []
  localStorage.removeItem('cart')
  saveCart()
  updateCartUI()
}

window.toggleCart = (open) => {
  const drawer = document.getElementById('cart-drawer')
  const shouldOpen = open === true ? true : open === false ? false : drawer.classList.contains('hidden')
  drawer.classList.toggle('hidden', !shouldOpen)
}

function updateCartUI() {
  const itemsEl = document.getElementById('cart-items')
  const total = cart.reduce((sum, c) => sum + Number(c.price) * c.qty, 0)
  document.getElementById('cart-total').textContent = `KSh ${total.toLocaleString()}`
  document.getElementById('cart-count-text').textContent = `(${cart.reduce((s,c)=>s+c.qty,0)})`
  const headerBtn = document.querySelector('header button.bg-gold')
  if (headerBtn) headerBtn.textContent = `Cart (${cart.reduce((s,c)=>s+c.qty,0)})`
  if (cart.length === 0) {
    itemsEl.innerHTML = `<p class="text-gray-400 text-center py-10">Your cart is empty.<br/>Add something luxurious ✨</p>`
    return
  }
  itemsEl.innerHTML = cart.map((c, i) => {
  const p = products.find(x => String(x.id) === String(c.id))
  const sizes = c.sizes?.length ? c.sizes : (p?.sizes || [])
  const colors = c.colors?.length ? c.colors : (p?.colors || [])
  const key = c.key || `${c.id}_${c.size || ''}_${c.color || ''}`
  return `
    <div class="flex gap-3 bg-black/40 rounded-xl p-3 border border-white/10">
      <img src="${c.img}" class="w-16 h-20 object-cover rounded-lg" />
      <div class="flex-1">
        <p class="font-semibold text-sm">${c.name}</p>
        <p class="text-gold font-bold text-sm mt-1">KSh ${((Number(c.price) * c.qty).toLocaleString())}</p>
        <p class="text-xs text-gray-400 mt-0.5">KSh ${Number(c.price).toLocaleString()} each</p>
        <div class="flex gap-2 mt-2">
          ${sizes.length ? `<select onchange="changeCartVariant('${key}', 'size', this.value)" class="bg-[#222] text-xs p-1.5 rounded text-white"><option value="">Size</option>${sizes.map(s => `<option ${s === c.size ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''}
          ${colors.length ? `<select onchange="changeCartVariant('${key}', 'color', this.value)" class="bg-[#222] text-xs p-1.5 rounded text-white"><option value="">Color</option>${colors.map(col => `<option ${col === c.color ? 'selected' : ''}>${col}</option>`).join('')}</select>` : ''}
        </div>
        <div class="flex items-center gap-2 mt-2">
          <button onclick="changeQty('${key}', -1)" class="w-7 h-7 bg-white/10 rounded-full">-</button>
          <span class="text-sm font-bold">${c.qty}</span>
          <button onclick="changeQty('${key}', 1)" class="w-7 h-7 bg-white/10 rounded-full">+</button>
          <button onclick="removeFromCart('${key}')" class="text-red-400 text-xs ml-2">Remove</button>
        </div>
      </div>
      <button onclick="removeFromCart('${key}')" class="text-gray-400 h-fit">×</button>
    </div>`
  }).join('')
}

render()
updateCartUI()

let modalImages = []
let modalIndex = 0
let modalQty = 1
let selectedSize = ""
let selectedColor = ""
let modalProduct = null

window.openProduct = (id) => {
  const p = products.find(x => String(x.id) === String(id))
  if (!p) return
  modalProduct = p
  modalImages = p.images || (p.img ? [p.img] : [])
  modalIndex = 0
  modalQty = 1
  selectedColor = (p.colors || [])[0] || ""
  selectedSize = (p.sizes || [])[0] || ""
  renderProductModal()
  const modal = document.getElementById('product-modal')
  modal.classList.remove('hidden')
  modal.classList.add('flex')
}

function renderProductModal() {
  const p = modalProduct
  const colors = p.colors || []
  const sizes = p.sizes || []
  document.getElementById('modal-content').innerHTML = `
    <div class="grid md:grid-cols-2">
      <div class="relative">
        <img id="modal-img" src="${modalImages[modalIndex]}" class="w-full h-72 md:h-full object-cover" />
        ${modalImages.length > 1 ? `
          <button onclick="modalPrev(event)" class="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white w-10 h-10 rounded-full text-xl">‹</button>
          <button onclick="modalNext(event)" class="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white w-10 h-10 rounded-full text-xl">›</button>
          <div class="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">${modalImages.map((_, i) => `<span class="w-2 h-2 rounded-full ${i === modalIndex ? 'bg-white' : 'bg-white/50'} inline-block"></span>`).join('')}</div>
        ` : ''}
      </div>
      <div class="p-6">
        <p class="text-[11px] tracking-widest text-gold uppercase">${p.cat} • New</p>
        <h3 class="text-2xl font-bold mt-1">${p.name}</h3>
        <div class="flex items-center gap-2 mt-2">
          <span class="font-bold text-xl text-gold">KSh ${Number(p.price).toLocaleString()}</span>
          ${p.oldPrice ? `<span class="text-gray-500 line-through text-sm">KSh ${Number(p.oldPrice).toLocaleString()}</span>` : ''}
        </div>
        <p class="text-gray-400 text-sm mt-3">Premium quality, perfect fit.</p>

        <p class="text-sm text-gray-400 mt-4 mb-2">Color: <span class="text-white">${selectedColor || 'One color'}</span></p>
        <div class="flex gap-2 flex-wrap">${colors.length ? colors.map((c, i) => `<button onclick="selectColor(${i})" class="px-3 py-1.5 rounded-full text-sm border ${selectedColor === c ? 'bg-white text-black border-white font-bold' : 'border-white/30 text-white'}">${c}</button>`).join('') : '<span class="text-gray-400 text-sm">One color</span>'}</div>

        <p class="text-sm text-gray-400 mt-4 mb-2">Size: <span class="text-white">${selectedSize || ''}</span></p>
        <div class="flex gap-2 flex-wrap">${sizes.length ? sizes.map(s => `<button onclick="selectSize('${s}')" class="w-11 h-11 rounded-lg border text-sm ${selectedSize === s ? 'bg-gold text-black border-gold font-bold' : 'border-white/30'}">${s}</button>`).join('') : '<span class="text-gray-400 text-sm">One size</span>'}</div>

        <p class="text-sm text-gray-400 mt-4 mb-2">Quantity</p>
        <div class="flex items-center gap-3">
          <button onclick="modalQtyChange(-1)" class="w-10 h-10 bg-white/10 rounded-full text-xl">-</button>
          <span class="font-bold text-lg">${modalQty}</span>
          <button onclick="modalQtyChange(1)" class="w-10 h-10 bg-white/10 rounded-full text-xl">+</button>
        </div>

        <button onclick="addToCartWithOptions(); closeProduct()" class="w-full mt-6 bg-gold text-black py-3 rounded-full font-bold">Add to Cart</button>
      </div>
    </div>
  `
}

window.selectColor = (i) => {
  selectedColor = modalProduct.colors[i]
  modalIndex = i
  if (modalIndex >= modalImages.length) modalIndex = 0
  renderProductModal()
}
window.selectSize = (s) => { selectedSize = s; renderProductModal() }
window.modalQtyChange = (d) => { modalQty = Math.max(1, modalQty + d); renderProductModal() }
window.modalNext = (e) => { e?.stopPropagation(); modalIndex = (modalIndex + 1) % modalImages.length; renderProductModal() }
window.modalPrev = (e) => { e?.stopPropagation(); modalIndex = (modalIndex - 1 + modalImages.length) % modalImages.length; renderProductModal() }
window.closeProduct = () => {
  const modal = document.getElementById('product-modal')
  modal.classList.add('hidden')
  modal.classList.remove('flex')
}

window.openCart = () => toggleCart(true)
window.closeCart = () => toggleCart(false)
window.renderCart = () => updateCartUI()

// --- CATEGORY COUNTS ---
function updateCategoryCounts() {
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v }
  const isShoe = (p) => /heel|sneaker|shoe|boot/i.test(p.name)
  const isAcc = (p) => /watch|handbag|bag|sunglass|chain|earring|necklace|ring|bracelet/i.test(p.name)

  set('cat-count-women', products.filter(p => p.cat === 'women').length)
  set('cat-count-men', products.filter(p => p.cat === 'men').length)
  set('cat-count-shoes', products.filter(isShoe).length)
  set('cat-count-accessories', products.filter(isAcc).length)
}

window.filterCategory = (cat) => {
  currentCat = cat
  render()
  updateCategoryCounts()
  document.getElementById('products-grid')?.scrollIntoView({ behavior: 'smooth' })
}
updateCategoryCounts()

// --- LOGIN 

window.openAccount = () => {
  const user = auth.currentUser
  if (user && user.email === ALLOWED_EMAIL) {
    document.getElementById('admin-modal').classList.remove('hidden')
    loadAdminProducts()
  } else {
    document.getElementById('account-modal').classList.remove('hidden')
  }
}

window.closeAdmin = () => document.getElementById('admin-modal').classList.add('hidden')

window.logoutAdmin = async () => {
  await signOut(auth)
  document.getElementById('account-btn').textContent = "Account"
  closeAdmin()
  location.reload()
}

window.closeAccount = () => document.getElementById('account-modal')?.classList.add('hidden')

window.loginWithGoogle = async () => {
  const errEl = document.getElementById('login-error')
  if (errEl) errEl.classList.add('hidden')
  try {
    const result = await signInWithPopup(auth, provider)
    const email = result.user.email
    if (email !== ALLOWED_EMAIL) {
      await signOut(auth)
      if (errEl) {
        errEl.textContent = "Access denied."
        errEl.classList.remove('hidden')
      }
      return
    }
    const btn = document.getElementById('account-btn')
    if (btn) btn.textContent = "Hi, Admin"
    closeAccount()
  } catch (e) {
    if (errEl) {
      errEl.textContent = e.message
      errEl.classList.remove('hidden')
    }
  }
}

onAuthStateChanged(auth, (user) => {
  if (user && user.email === ALLOWED_EMAIL) {
    const btn = document.getElementById('account-btn')
    if (btn) btn.textContent = "Add product"
  }
})

window.loadAdminProducts = async () => {
  const list = document.getElementById('admin-product-list')
  if (!list) return
  list.innerHTML = "Loading..."
  const snap = await getDocs(collection(db, "products"))
  list.innerHTML = ""
  snap.forEach(d => {
    const p = d.data()
    list.innerHTML += `<div class="flex justify-between items-center bg-[#222] p-3 rounded-lg mb-2">
      <span>${p.name} - KSh ${p.price}</span>
      <div class="flex gap-2">
        <button onclick="editProduct('${d.id}')" class="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm font-bold">Edit</button>
        <button onclick="deleteProduct('${d.id}')" class="text-red-400 text-sm">Delete</button>
      </div>
    </div>`
  })
}

let editingId = null

window.editProduct = async (id) => {
  const snap = await getDoc(doc(db, "products", id))
  if (!snap.exists()) return alert("Not found")
  const p = snap.data()
  editingId = id

  // Fill form with existing info
  document.getElementById('new-name').value = p.name || ""
  document.getElementById('new-price').value = p.oldPrice || p.price || ""
  document.getElementById('new-discount').value = p.discount || 0
  document.getElementById('new-category').value = p.cat || "women"
  const imgs = p.images || (p.img ? [p.img] : [])
  document.getElementById('new-images-urls').value = imgs.join(', ')
  uploadedImages = []
  const preview = document.getElementById('new-images-preview')
  if (preview) preview.innerHTML = imgs.map(i => `<img src="${i}" class="w-16 h-16 object-cover rounded-lg">`).join('')
  document.getElementById('new-sizes').value = (p.sizes || []).join(', ')
  document.getElementById('new-colors').value = (p.colors || []).join(', ')

  window.calcFinal()

  // Change button to Update mode
  const btn = document.querySelector('button[onclick="addProduct()"]') || document.getElementById('add-product-btn')
  if (btn) { btn.textContent = "Update Product"; btn.style.background = "#2563eb" } // blue

  // Scroll to top of form
  document.getElementById('new-name')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  document.getElementById('new-name')?.focus()
}

let uploadedImageData = ""
let uploadedImages = [] // array of base64 images

// Handle multiple file upload
document.getElementById('new-images-files')?.addEventListener('change', (e) => {
  uploadedImages = []
  const preview = document.getElementById('new-images-preview')
  preview.innerHTML = ""
  Array.from(e.target.files).forEach(file => {
    const reader = new FileReader()
    reader.onload = () => {
      uploadedImages.push(reader.result)
      preview.innerHTML += `<img src="${reader.result}" class="w-16 h-16 object-cover rounded-lg">`
    }
    reader.readAsDataURL(file)
  })
})

// Show final price live as you type
window.calcFinal = () => {
  const original = Number(document.getElementById('new-price').value || 0)
  const discount = Number(document.getElementById('new-discount').value || 0)
  const final = Math.max(0, original - discount)
  const el = document.getElementById('final-price-preview')
  if (el) el.textContent = `Final price: KSh ${final.toLocaleString()} ${discount ? `(You save KSh ${discount.toLocaleString()})` : ''}`
}

// When user picks image from device
window.previewImage = (event) => {
  const file = event.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    uploadedImageData = e.target.result // base64
    const preview = document.getElementById('new-image-preview')
    preview.src = uploadedImageData
    preview.classList.remove('hidden')
  }
  reader.readAsDataURL(file)
}

window.editProduct = async (id) => {
  const snap = await getDoc(doc(db, "products", id))
  if (!snap.exists()) return alert("Not found")
  const p = snap.data()
  editingId = id

  document.getElementById('new-name').value = p.name || ""
  document.getElementById('new-price').value = p.oldPrice || p.price || ""
  document.getElementById('new-discount').value = p.discount || 0
  document.getElementById('new-category').value = p.cat || "women"
  document.getElementById('new-image').value = p.img || ""
  uploadedImageData = ""
  const preview = document.getElementById('new-image-preview')
  if (preview) { preview.src = p.img; preview.classList.remove('hidden') }

  window.calcFinal()

  const btn = document.querySelector('button[onclick="addProduct()"]') || document.getElementById('add-product-btn')
  if (btn) { btn.textContent = "Update Product"; btn.style.background = "#2563eb" }
  document.getElementById('new-name')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

window.addProduct = async () => {
  const name = document.getElementById('new-name').value.trim()
  const originalPrice = Number(document.getElementById('new-price').value)
  const discount = Number(document.getElementById('new-discount').value || 0)
  const cat = document.getElementById('new-category').value
  const urlText = document.getElementById('new-images-urls')?.value.trim() || ""
  const urlImages = urlText ? urlText.split(',').map(u => u.trim()).filter(Boolean) : []
  const allImages = [...uploadedImages, ...urlImages]
  const images = allImages.length ? allImages : ["https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&q=80"]
  const sizes = (document.getElementById('new-sizes')?.value || "").split(',').map(s => s.trim()).filter(Boolean)
  const colors = (document.getElementById('new-colors')?.value || "").split(',').map(s => s.trim()).filter(Boolean)

  if (!name || !originalPrice) return alert("Name + Original Price required")
  if (discount >= originalPrice) return alert("Discount must be less than Original Price")

  const finalPrice = originalPrice - discount
  const data = {
    name,
    price: finalPrice,
    oldPrice: originalPrice,
    discount: discount,
    cat: cat,
    images: images,
    img: images[0], // keep for old code
    sizes: sizes,
    colors: colors,
    createdAt: Date.now()
  }

  if (editingId) {
    await updateDoc(doc(db, "products", editingId), data)
    alert(`Product updated! Final price: KSh ${finalPrice}`)
    editingId = null
    const btn = document.querySelector('button[onclick="addProduct()"]') || document.getElementById('add-product-btn')
    if (btn) { btn.textContent = "Add Product"; btn.style.background = "" }
  } else {
    await addDoc(collection(db, "products"), data)
    alert(`Product added! Final price: KSh ${finalPrice}`)
  }

  // Clear form
  document.getElementById('new-images-urls').value = ""
  document.getElementById('new-sizes').value = ""
  document.getElementById('new-colors').value = ""
  document.getElementById('new-images-preview').innerHTML = ""
  uploadedImages = []
  document.getElementById('new-image').value = ""
  document.getElementById('new-image-preview').classList.add('hidden')
  uploadedImageData = ""
  window.calcFinal()
  loadAdminProducts()
  loadFirestoreProducts()
}

window.deleteProduct = async (id) => {
  if (!confirm("Delete this product?")) return
  await deleteDoc(doc(db, "products", id))
  loadAdminProducts()
}

// ===== AUTO LOCATION =====
const DELIVERY_FEES = {
  "Town": 100,
  "Mlolongo": 100,
  "Kitengela": 300,
  "Syokimau": 300,
  "Nairobi CBD": 350,
  "Pickup - Imaara Daima Store": 0
}

const SHOP_LAT = -1.3135065; // Imaara
const SHOP_LNG = 36.9063508;
const BASE_FEE = 150;
const PER_KM = 30;
const MIN_FEE = 150;
const MAX_FEE = 800;

function calcDistanceFee(lat, lng) {
  if (!lat || !lng) return null;
  const R = 6371;
  const dLat = (lat - SHOP_LAT) * Math.PI / 180;
  const dLng = (lng - SHOP_LNG) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(SHOP_LAT*Math.PI/180)*Math.cos(lat*Math.PI/180)*Math.sin(dLng/2)**2;
  const d = 2 * R * Math.asin(Math.sqrt(a));
  let fee = Math.round(BASE_FEE + (d * PER_KM));
  fee = Math.max(MIN_FEE, Math.min(MAX_FEE, fee));
  return { distanceKm: d.toFixed(1), fee };
}

function getCartItems() {
  return cart.map(c => ({ ...c, price: Number(c.price), qty: c.qty }))
}


window.openCheckout = function() {
  if (cart.length === 0) return alert("Cart is empty")
  let items = getCartItems()
  let subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)

  document.getElementById('product-modal').innerHTML = `
  <div class="bg-white text-black w-[calc(100%-420px)] h-full p-6 overflow-y-auto shadow-2xl absolute left-0 top-0">
    <div class="flex justify-between items-center"><h3 class="font-bold text-xl">Checkout</h3>
    <button onclick="closeProduct()" class="text-2xl">&times;</button></div>

    <input id="co-name" placeholder="Full Name *" class="w-full border-2 border-gray-300 p-3 rounded-xl mt-4">
    <input id="co-phone" placeholder="Phone - 0712... *" class="w-full border-2 border-gray-300 p-3 rounded-xl mt-2">
    <input id="co-email" placeholder="Email for Receipt *" class="w-full border-2 border-gray-300 p-3 rounded-xl mt-2">

    <div class="mt-4 bg-gray-100 p-3 rounded-xl border border-gray-300">
      <div class="flex justify-between items-center">
        <label class="text-sm font-bold">Pickup / Delivery Location *</label>
        <button onclick="detectLocation()" class="text-xs bg-black text-white px-3 py-1.5 rounded-full">Detect My Location</button>
      </div>
      <p id="co-loc-status" class="text-xs mt-1">Tap Detect to auto-fill + auto-calculate delivery. You can edit it below.</p>
      <input id="co-address" placeholder="Estate / Street / House No - will auto-fill, you can edit" class="w-full border-2 border-gray-300 bg-white p-3 rounded-xl mt-2">
      <input id="co-maps" placeholder="Google Maps link - auto-generated" class="w-full border-2 border-gray-300 bg-white p-3 rounded-xl mt-2">
      <input type="hidden" id="co-lat">
      <input type="hidden" id="co-lng">
    </div>

    <label class="text-sm font-bold mt-4 block">Payment Method</label>
    <select id="co-pay" class="w-full border-2 border-gray-300 p-3 rounded-xl mt-1">
      <option value="M-Pesa Till">M-Pesa</option>
    </select>

    <div class="mt-4 text-sm space-y-1">
      <div class="flex justify-between"><span>Subtotal</span><span>KSh ${subtotal.toLocaleString()}</span></div>
      <div class="flex justify-between"><span>Delivery</span><span id="co-fee">Detect location for delivery fee</span></div>
      <div class="flex justify-between font-bold text-lg"><span>Total</span><span id="co-total">KSh ${subtotal.toLocaleString()}</span></div>
    </div>

    <button onclick="placeOrder()" class="w-full bg-black text-white py-3 rounded-full mt-4 font-bold">Place Order</button>
    <p class="text-xs text-center mt-2">You will get a receipt PDF on email.</p>
  </div>`
  document.getElementById('product-modal').classList.remove('hidden')
  document.getElementById('product-modal').classList.add('flex')
}

window.detectLocation = function() {
  const status = document.getElementById('co-loc-status');
  if (!navigator.geolocation) return alert("Geolocation not supported");
  status.innerText = "Detecting location...";
  navigator.geolocation.getCurrentPosition(async pos => {
    const lat = pos.coords.latitude, lng = pos.coords.longitude;
    document.getElementById('co-lat').value = lat;
    document.getElementById('co-lng').value = lng;
    document.getElementById('co-maps').value = `https://www.google.com/maps?q=${lat},${lng}`;

    // Reverse geocode address
    try {
      let r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
      let j = await r.json();
      document.getElementById('co-address').value = j.display_name || "";
    } catch(e){}

    // AUTO FEE
    let calc = calcDistanceFee(lat, lng);
    if (calc) {
      document.getElementById('co-fee').innerText = `KSh ${calc.fee.toLocaleString()} (${calc.distanceKm} km)`;
      let items = getCartItems();
      let subtotal = items.reduce((s,i)=>s+i.price*i.qty,0);
      document.getElementById('co-total').innerText = `KSh ${(subtotal+calc.fee).toLocaleString()}`;
      status.innerText = `Found you! ${calc.distanceKm} km away - Delivery KSh ${calc.fee}`;
      // Save fee for placeOrder
      window._autoFee = calc.fee;
    }
  }, ()=> status.innerText = "Could not detect - type address manually");
}

window.placeOrder = function() {
  try {
    let name = document.getElementById('co-name')?.value.trim()
    let phone = document.getElementById('co-phone')?.value.trim()
    let email = document.getElementById('co-email')?.value.trim() || ""
    let address = document.getElementById('co-address')?.value.trim()
    let maps = document.getElementById('co-maps')?.value.trim() || ""
    let lat = document.getElementById('co-lat')?.value || ""
    let lng = document.getElementById('co-lng')?.value || ""

    if (!name || !phone || !address) return alert("Fill Name, Phone, Location first")

    let items = getCartItems()
    if (!items.length) return alert("Cart empty")
    let subtotal = items.reduce((s,i)=>s+i.price*i.qty,0)
    // If they didn't Detect, default to 200. If they did, use auto fee.
    let deliveryFee = window._autoFee || 200
    let total = subtotal + deliveryFee

    window._pendingOrder = {
      name, phone, email, area: "", address, items, subtotal, deliveryFee, total,
      maps, lat, lng,
      orderNo: "MECHAA-" + Math.floor(1000+Math.random()*9000)
    }

    let payModal = document.getElementById('paymentModal')
    if (!payModal) { alert("paymentModal NOT FOUND"); return }
    payModal.style.display = 'flex'
    document.getElementById('pay-total').innerText = `KSh ${total.toLocaleString()}`
    document.getElementById('pay-orderNo').innerText = window._pendingOrder.orderNo
  } catch(e) {
    console.error(e)
    alert("Error: " + e.message)
  }
}

// ===== ADMIN ORDERS - DARK THEME VERSION =====
let _allOrders = []

window.loadOrders = async function() {
  const list = document.getElementById('orders-list')
  if (!list) return
  list.innerHTML = "Loading orders..."
  const snap = await getDocs(collection(db, "orders"))
  _allOrders = []
  snap.forEach(d => _allOrders.push({ docId: d.id, ...d.data() }))

  // --- SEARCH by last 4 digits ---
  const q = (document.getElementById('order-search')?.value || "").trim()
  let orders = [..._allOrders]
  if (q) {
    orders = orders.filter(o => (o.orderNo || "").slice(-4).includes(q) || (o.orderNo || "").includes(q))
  }

  // --- SORT: newest first, cancelled ALWAYS at bottom ---
  orders.sort((a, b) => {
    const aCan = (a.status === 'cancelled' || a.paymentStatus === 'REJECTED' || a.paymentStatus === 'CANCELLED')
    const bCan = (b.status === 'cancelled' || b.paymentStatus === 'REJECTED' || b.paymentStatus === 'CANCELLED')
    if (aCan !== bCan) return aCan ? 1 : -1 // cancelled to bottom
    return new Date(b.createdAt) - new Date(a.createdAt) // newest on top
  })

  if (orders.length === 0) { list.innerHTML = "<p class='text-gray-400 text-sm'>No orders found.</p>"; return }

  list.innerHTML = orders.map(o => {
    const isCancelled = o.status === 'cancelled' || o.paymentStatus === 'REJECTED' || o.paymentStatus === 'CANCELLED'
    const isDelivered = o.status === 'delivered'
    const isPaid = o.paymentStatus === 'PAID'
    const fmt = (t) => t ? new Date(t).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' }) : '-'
    const statusLabel = isCancelled ? 'CANCELLED' : isDelivered ? 'DELIVERED' : isPaid ? 'PAID' : 'PENDING'
    const statusColor = isCancelled ? 'bg-red-500/20 text-red-400' : isDelivered ? 'bg-blue-500/20 text-blue-400' : isPaid ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'

    return `
    <div class="bg-[#222] rounded-xl p-4 text-white ${isCancelled ? 'opacity-60 border border-red-500/50' : ''}">
      <div class="flex justify-between">
        <b>${o.orderNo}</b>
        <span class="text-xs px-2 py-1 rounded-full ${statusColor}">${statusLabel}</span>
      </div>
      <p class="text-sm mt-1">${o.customer?.name || '-'} - ${o.customer?.phone || ''}</p>
      <p class="text-sm text-gray-400">${o.customer?.email || 'No email saved'}</p>
      <p class="text-sm text-gray-300">📍 ${o.location?.area || ''} - ${o.location?.address || ''}</p>
      ${o.location?.mapsLink ? `<a href="${o.location.mapsLink}" target="_blank" class="text-[#C9A227] text-sm underline">Open in Maps</a>` : ''}
      <p class="text-sm mt-1">${(o.items||[]).map(i => `${i.name} x${i.qty}`).join(', ')}</p>
      <p class="font-bold mt-1">Total: KSh ${(o.total||0).toLocaleString()} - ${o.paymentMethod || 'M-Pesa'}</p>

      <div class="text-xs text-gray-400 mt-2 space-y-0.5 border-t border-white/10 pt-2">
        <p> Ordered: ${fmt(o.createdAt)}</p>
        <p> Confirmed: ${fmt(o.confirmedAt)}</p>
        <p> Delivered: ${fmt(o.deliveredAt)}</p>
      </div>

      <div class="flex flex-wrap gap-2 mt-3">
        ${!isPaid && !isCancelled ? `<button onclick="confirmPayment('${o.docId}')" class="bg-green-600 text-white px-3 py-1.5 rounded-full text-xs">Confirm Payment</button>` : ''}
        ${isPaid && !isDelivered && !isCancelled ? `<button onclick="markDelivered('${o.docId}')" class="bg-blue-600 text-white px-3 py-1.5 rounded-full text-xs">📦 Mark Delivered</button>` : ''}
        ${!isCancelled && !isDelivered ? `<button onclick="cancelOrder('${o.docId}')" class="bg-red-600 text-white px-3 py-1.5 rounded-full text-xs">Cancel Order</button>` : ''}
        <button onclick="generateReceipt('${o.docId}')" class="bg-[#C9A227] text-black px-3 py-1.5 rounded-full text-xs font-bold">Receipt PDF</button>
        <button onclick="sendReceiptEmail('${o.docId}')" class="bg-blue-600 text-white px-3 py-1.5 rounded-full text-xs">Email Receipt</button>
      </div>
    </div>`
  }).join('')
}

window.confirmPayment = async function(docId) {
  if (!confirm("Did you confirm this payment?")) return
  await updateDoc(doc(db, "orders", docId), {
    status: "completed",
    paymentStatus: "PAID",
    confirmedAt: new Date().toISOString()
  })
  alert("COMPLETED at " + new Date().toLocaleString())
  loadOrders()
}

window.cancelOrder = async function(docId) {
  if (!confirm("Cancel this order?")) return
  await updateDoc(doc(db, "orders", docId), {
    status: "cancelled",
    paymentStatus: "CANCELLED",
    cancelledAt: new Date().toISOString()
  })
  loadOrders()
}

window.markDelivered = async function(docId) {
  if (!confirm("Mark this order as DELIVERED?")) return
  await updateDoc(doc(db, "orders", docId), {
    status: "delivered",
    deliveredAt: new Date().toISOString()
  })
  alert("DELIVERED")
  loadOrders()
}

// ===== RECEIPT PDF =====
window.generateReceipt = async function(docId) {
  const snap = await getDoc(doc(db, "orders", docId))
  const o = snap.data()
  const { jsPDF } = window.jspdf
  const pdf = new jsPDF()

  pdf.setFontSize(20)
  pdf.text("MECHAA COLLECTIONS", 20, 20)
  pdf.setFontSize(11)
  pdf.text(`Receipt: ${o.orderNo}`, 20, 30)
  pdf.text(`Date: ${new Date(o.createdAt).toLocaleString()}`, 20, 36)
  pdf.text(`Customer: ${o.customer.name}`, 20, 46)
  pdf.text(`Phone: ${o.customer.phone}`, 20, 52)
  pdf.text(`Email: ${o.customer.email}`, 20, 58)
  pdf.text(`Delivery: ${o.location.area} - ${o.location.address}`, 20, 64)
  pdf.text(`Payment: ${o.paymentMethod} - ${o.paymentStatus}`, 20, 70)

  let y = 82
  pdf.text("Item", 20, y)
  pdf.text("Qty", 110, y)
  pdf.text("Price", 150, y)
  y += 6
  o.items.forEach(i => {
    pdf.text(i.name, 20, y)
    pdf.text(String(i.qty), 110, y)
    pdf.text(`KSh ${(i.price*i.qty).toLocaleString()}`, 150, y)
    y += 6
  })
  y += 4
  pdf.text(`Subtotal: KSh ${o.subtotal.toLocaleString()}`, 20, y); y += 6
  pdf.text(`Delivery: KSh ${o.deliveryFee.toLocaleString()}`, 20, y); y += 6
  pdf.setFontSize(13)
  pdf.text(`TOTAL PAID: KSh ${o.total.toLocaleString()}`, 20, y)
  pdf.setFontSize(10)
  pdf.text("Thank you for shopping with Mechaa Collections!", 20, y + 15)

  pdf.save(`Receipt-${o.orderNo}.pdf`)
}

// ===== EMAIL RECEIPT (EmailJS) =====
window.sendReceiptEmail = async function(docId) {
  let snap = await getDoc(doc(db, "orders", docId))
  if (!snap.exists()) return alert("Order not found")
  let o = snap.data()
  let email = o.customer?.email
  if (!email) return alert("No email saved for this order - customer didn't enter one at checkout.")
  let subject = encodeURIComponent(`Receipt ${o.orderNo} - Mecha Collections`)
  let body = encodeURIComponent(`Hello ${o.customer?.name},\n\nYour order ${o.orderNo} is confirmed.\n\nItems: ${(o.items||[]).map(i=>i.name+' x'+i.qty).join(', ')}\nTotal: KSh ${o.total}\nPayment: M-Pesa to 0117395929\nAddress: ${o.location?.address}\nOrdered: ${new Date(o.createdAt).toLocaleString()}\nConfirmed: ${o.confirmedAt ? new Date(o.confirmedAt).toLocaleString() : '-'}\n\nThank you!`)
  window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank")
}

// Customer clicks "I Have Paid" - No code needed, just save as PENDING
window.completeOrder = async function() {
  let order = window._pendingOrder;
  if (!order) return alert("Order expired, try again");

  let finalOrder = {
    orderNo: order.orderNo,
    customer: { name: order.name, phone: order.phone, email: order.email || "" },
    location: { area: order.area, address: order.address, mapsLink: order.maps, lat: order.lat, lng: order.lng },
    items: order.items.map(i => ({ name: i.name, price: i.price, qty: i.qty })),
    subtotal: order.subtotal, deliveryFee: order.deliveryFee, total: order.total,
    paymentMethod: "M-Pesa Send Money",
    paymentTo: "0117395929",
    mpesaCode: "", // No code - admin will check M-Pesa App manually
    paymentStatus: "PENDING",
    status: "pending",
    createdAt: new Date().toISOString(),
    confirmedAt: null,
    deliveredAt: null,
  };

  await addDoc(collection(db, "orders"), finalOrder);
  localStorage.removeItem('cart'); updateCartUI();
  document.getElementById('paymentModal').style.display = 'none';
  alert(` Order Sent! Order No: ${finalOrder.orderNo}\n.`);
}

window.closePayment = function() {
  document.getElementById('paymentModal').style.display = 'none';
}

window.closePayment = function() {
  document.getElementById('paymentModal').style.display = 'none';
}

let _orderTab = "pending";
window.setOrderTab = function(tab) {
  _orderTab = tab;
  document.getElementById('tab-pending').className = tab==='pending' ? "bg-yellow-400 px-4 py-2 rounded-full font-bold" : "bg-gray-200 px-4 py-2 rounded-full";
  document.getElementById('tab-completed').className = tab==='completed' ? "bg-green-400 px-4 py-2 rounded-full font-bold" : "bg-gray-200 px-4 py-2 rounded-full";
  document.getElementById('tab-cancelled').className = tab==='cancelled' ? "bg-red-400 px-4 py-2 rounded-full font-bold" : "bg-gray-200 px-4 py-2 rounded-full";
  loadAdminOrders();
}

window.loadAdminOrders = async function() {
  let q = query(collection(db, "orders"), where("status", "==", _orderTab), orderBy("createdAt", "desc"));
  let snap = await getDocs(q);
  let html = "";
  if (snap.empty) html = `<p class="text-center p-4">No ${_orderTab} orders</p>`;
  snap.forEach(docSnap => {
    let o = docSnap.data(); let id = docSnap.id;
    html += `
    <div class="border p-3 rounded-xl mb-2 bg-white text-black">
      <p><b>${o.orderNo}</b> - KSh ${o.total} - Code: <b>${o.mpesaCode}</b></p>
      <p class="text-sm">${o.customer.name} - ${o.customer.phone}</p>
      <p class="text-sm">${o.location.address} - ${o.location.area}</p>
      <p class="text-xs">Items: ${o.items.map(i=>i.name+' x'+i.qty).join(', ')}</p>
      ${ _orderTab === 'pending' ? `
        <div class="flex gap-2 mt-2">
          <button onclick="confirmOrder('${id}')" class="bg-green-500 text-white px-3 py-2 rounded-lg font-bold flex-1"> Confirm Payment</button>
          <button onclick="rejectOrder('${id}')" class="bg-red-500 text-white px-3 py-2 rounded-lg font-bold flex-1"> Reject</button>
        </div>` : `` }
    </div>`;
  });
  document.getElementById('adminOrdersList').innerHTML = html;
}

// YOU CLICK THIS AFTER CHECKING M-PESA APP
window.confirmOrder = async function(id) {
  if (!confirm("Did you see this payment in your M-Pesa App?")) return;
  await updateDoc(doc(db, "orders", id), { status: "completed", paymentStatus: "PAID", confirmedAt: new Date().toISOString() });
  alert(" Order marked COMPLETED - Now generate receipt");
  loadAdminOrders();
  // Optional: open WhatsApp to customer
  // window.open(`https://wa.me/254...?text=Your order is confirmed...`)
}

window.rejectOrder = async function(id) {
  if (!confirm("Reject this order? It will move to Cancelled.")) return;
  await updateDoc(doc(db, "orders", id), { status: "cancelled", paymentStatus: "REJECTED" });
  loadAdminOrders();
}

// 1. CONFIRM PAYMENT - Marks PENDING -> COMPLETED
window.confirmPayment = async function(orderNoOrId) {
  try {
    console.log("Confirm clicked:", orderNoOrId);
    if (!confirm("Did you see this payment in your M-Pesa App? Click OK to mark COMPLETED.")) return;

    // Try to find by Doc ID first, then by orderNo
    let docRef = doc(db, "orders", orderNoOrId);
    let snap = await getDoc(docRef);
    if (!snap.exists()) {
      // Search by orderNo field
      let q = query(collection(db, "orders"), where("orderNo", "==", orderNoOrId));
      let qsnap = await getDocs(q);
      if (qsnap.empty) return alert("Order not found: " + orderNoOrId);
      docRef = qsnap.docs[0].ref;
      snap = qsnap.docs[0];
    }
    await updateDoc(docRef, { status: "completed", paymentStatus: "PAID", confirmedAt: new Date().toISOString() });
    alert("✅ Order " + orderNoOrId + " marked COMPLETED");
    if (typeof loadAdminOrders === "function") loadAdminOrders();
    else location.reload();
  } catch(e) { console.error(e); alert("Error confirming: " + e.message); }
};

// Keep old name working too
window.confirmOrder = window.confirmPayment;

// 2. RECEIPT PDF - Downloads / Prints receipt
window.downloadReceipt = async function(orderNoOrId) {
  try {
    let data = await getOrderData(orderNoOrId);
    if (!data) return alert("Order not found");
    let win = window.open("", "_blank");
    win.document.write(`
      <html><head><title>Receipt ${data.orderNo}</title>
      <style>body{font-family:Arial;padding:20px;color:#111} table{width:100%;border-collapse:collapse} td{padding:8px;border-bottom:1px solid #ddd}</style>
      </head><body>
      <h2>MECHA COLLECTIONS</h2><p>Receipt - ${data.orderNo}</p>
      <p>Name: ${data.customer?.name}<br>Phone: ${data.customer?.phone}</p>
      <p><br>Address: ${data.location?.address}</p>
      <table>${data.items.map(i=>`<tr><td>${i.name} x${i.qty}</td><td>KSh ${(i.price*i.qty).toLocaleString()}</td></tr>`).join("")}</table>
      <p>Subtotal: KSh ${data.subtotal}<br>Delivery: KSh ${data.deliveryFee}<br><b>Total: KSh ${data.total}</b></p>
      <p>Payment: M-Pesa Send Money to 0117395929<br>Status: ${data.paymentStatus} / ${data.status}</p>
      <p>Thank you for shopping with Mecha Collections!</p>
      <script>window.print()<\/script>
      </body></html>`);
  } catch(e) { console.error(e); alert("Receipt error: " + e.message); }
};
window.generateReceipt = window.downloadReceipt;
window.receiptPDF = window.downloadReceipt;

// 3. EMAIL RECEIPT - Opens email with receipt
window.emailReceipt = async function(orderNoOrId) {
  try {
    let data = await getOrderData(orderNoOrId);
    if (!data) return alert("Order not found");
    let email = data.customer?.email || prompt("Customer email?");
    if (!email) return;
    let subject = encodeURIComponent(`Receipt ${data.orderNo} - Mecha Collections`);
    let body = encodeURIComponent(`Hello ${data.customer.name},\n\nThank you! Your order ${data.orderNo} is confirmed.\n\nItems: ${data.items.map(i=>i.name+' x'+i.qty).join(', ')}\nTotal: KSh ${data.total}\nPayment: M-Pesa to 0117395929\nAddress: ${data.location.address}\n\nThank you!`);
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank");
  } catch(e) { console.error(e); alert("Email error: " + e.message); }
};

// Helper - get order by ID or orderNo
async function getOrderData(orderNoOrId) {
  let docRef = doc(db, "orders", orderNoOrId);
  let snap = await getDoc(docRef);
  if (snap.exists()) return snap.data();
  let q = query(collection(db, "orders"), where("orderNo", "==", orderNoOrId));
  let qsnap = await getDocs(q);
  if (!qsnap.empty) return qsnap.docs[0].data();
  return null;
}

// === FIX: Exact names from loadOrders - lines 561-563 ===
window.confirmPayment = async function(docId) {
  try {
    if (!confirm("Confirmed the payment??.")) return;
    await updateDoc(doc(db, "orders", docId), { 
      status: "completed", 
      paymentStatus: "PAID", 
      confirmedAt: new Date().toISOString() 
    });
    alert(" Order COMPLETED");
    window.loadOrders(); // refresh list
  } catch(e) { console.error(e); alert("Error: " + e.message); }
}

window.generateReceipt = async function(docId) {
  try {
    let snap = await getDoc(doc(db, "orders", docId));
    if (!snap.exists()) return alert("Order not found");
    let o = snap.data();
    let win = window.open("", "_blank");
    win.document.write(`
      <html><head><title>Receipt ${o.orderNo}</title>
      <style>body{font-family:Arial;padding:20px;color:#111} table{width:100%;border-collapse:collapse} td{padding:8px;border-bottom:1px solid #ddd}</style>
      </head><body>
      <h2>MECHA COLLECTIONS</h2><p>Receipt - ${o.orderNo}</p>
      <p>Name: ${o.customer?.name}<br>Phone: ${o.customer?.phone}<br>Address: ${o.location?.address} - ${o.location?.area}</p>
      <table>${(o.items||[]).map(i=>`<tr><td>${i.name} x${i.qty}</td><td>KSh ${(i.price*i.qty).toLocaleString()}</td></tr>`).join("")}</table>
      <p>Subtotal: KSh ${o.subtotal}<br>Delivery: KSh ${o.deliveryFee}<br><b>Total: KSh ${o.total}</b></p>
      <p>Payment: M-Pesa Send Money to 0117395929<br>Status: ${o.paymentStatus} / ${o.status}</p>
      <p>Thank you for shopping with Mecha Collections!</p>
      <script>window.print()<\/script>
      </body></html>`);
  } catch(e) { console.error(e); alert("Receipt error: " + e.message); }
}

window.sendReceiptEmail = async function(docId) {
  try {
    let snap = await getDoc(doc(db, "orders", docId));
    if (!snap.exists()) return alert("Order not found");
    let o = snap.data();
    let email = o.customer?.email || prompt("Customer email? (not saved for this order)");
    if (!email) return;
    let subject = encodeURIComponent(`Receipt ${o.orderNo} - Mecha Collections`);
    let body = encodeURIComponent(`Hello ${o.customer?.name},\n\nYour order ${o.orderNo} is confirmed.\n\nItems: ${(o.items||[]).map(i=>i.name+' x'+i.qty).join(', ')}\nTotal: KSh ${o.total}\nPayment: M-Pesa to 0117395929\nAddress: ${o.location?.address}\n\nThank you!`);
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank");
  } catch(e) { console.error(e); alert("Email error: " + e.message); }
}

// Aliases so old names also work
window.downloadReceipt = window.generateReceipt;
window.emailReceipt = window.sendReceiptEmail;


let modalProductId = null

window.openProductModal = async (id) => {
  const snap = await getDoc(doc(db, "products", id))
  if (!snap.exists()) return
  const p = snap.data()
  modalImages = p.images || (p.img ? [p.img] : [])
  modalIndex = 0
  modalProductId = id
  document.getElementById('modal-name').textContent = p.name
  document.getElementById('modal-price').textContent = `KSh ${p.price} ${p.oldPrice ? `/ KSh ${p.oldPrice}` : ''}`
  document.getElementById('modal-add-btn').onclick = () => { addToCart(id); closeProductModal() }
  updateModalImage()
  document.getElementById('product-modal').classList.remove('hidden')
}

function updateModalImage() {
  document.getElementById('modal-img').src = modalImages[modalIndex]
  document.getElementById('modal-dots').innerHTML = modalImages.map((_, i) =>
    `<span class="w-2 h-2 rounded-full ${i === modalIndex ? 'bg-white' : 'bg-gray-500'} inline-block"></span>`
  ).join('')
}

window.modalNext = (e) => { e?.stopPropagation(); modalIndex = (modalIndex + 1) % modalImages.length; updateModalImage() }
window.modalPrev = (e) => { e?.stopPropagation(); modalIndex = (modalIndex - 1 + modalImages.length) % modalImages.length; updateModalImage() }
window.closeProductModal = () => document.getElementById('product-modal').classList.add('hidden')