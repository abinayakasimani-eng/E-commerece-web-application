const state = { products: [], cart: [] };

function formatPrice(value) {
  return "₹" + value.toLocaleString("en-IN");
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  grid.innerHTML = state.products
    .map(
      (product) => `
        <article class="product-card">
          <div class="emoji">${product.image}</div>
          <h3>${product.name}</h3>
          <p>${product.description}</p>
          <div class="price-row">
            <strong>${formatPrice(product.price)}</strong>
            <button class="add-btn" data-id="${product.id}">Add</button>
          </div>
        </article>
      `
    )
    .join("");
}

function renderCart() {
  const cartItems = document.getElementById("cart-items");
  const cartCount = document.getElementById("cart-count");
  const cartTotal = document.getElementById("cart-total");

  if (state.cart.length === 0) {
    cartItems.innerHTML = "Cart is empty.";
    cartCount.textContent = "Cart (0)";
    cartTotal.textContent = "Total: ₹0";
    return;
  }

  const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);

  cartCount.textContent = `Cart (${itemCount})`;
  cartTotal.textContent = `Total: ${formatPrice(total)}`;
  cartItems.innerHTML = state.cart
    .map(
      (item) => `
        <div class="cart-item">
          <span>${item.name} × ${item.quantity}</span>
          <strong>${formatPrice(item.price * item.quantity)}</strong>
        </div>
      `
    )
    .join("");
}

async function loadProducts() {
  const response = await fetch("/api/products");
  state.products = await response.json();
  renderProducts();
}

async function loadCart() {
  const response = await fetch("/api/cart");
  state.cart = await response.json();
  renderCart();
}

async function addToCart(productId) {
  const response = await fetch("/api/cart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId }),
  });

  state.cart = await response.json();
  renderCart();
}

document.addEventListener("click", async (event) => {
  const button = event.target.closest(".add-btn");
  if (!button) return;
  await addToCart(Number(button.dataset.id));
});

loadProducts();
loadCart();
