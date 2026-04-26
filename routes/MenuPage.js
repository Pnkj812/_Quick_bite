// MenuPage.js
document.addEventListener("DOMContentLoaded", () => {
  initMenu();
});

// Initialize menu counters
async function initMenu() {
  const cart = await fetchCart();
  document.querySelectorAll(".box").forEach(box => {
    const productName = box.querySelector("h3").innerText;
    const price = parseFloat(box.dataset.price);

    const item = cart.find(i => i.product_name === productName);
    const btnContainer = box.querySelector(".btn-container");

    if (item) {
      renderCounter(btnContainer, productName, price, item.quantity);
    } else {
      renderAddButton(btnContainer, productName, price);
    }
  });
}

// Fetch cart from backend
async function fetchCart() {
  try {
    const res = await fetch("/cart", { credentials: "include" });
    const data = await res.json();
    return Array.isArray(data.cart) ? data.cart : [];
  } catch (err) {
    console.error("❌ Fetch cart error:", err);
    return [];
  }
}

// Render ADD button
function renderAddButton(container, productName, price) {
  container.innerHTML = "";
  const btn = document.createElement("button");
  btn.className = "btn";
  btn.textContent = "ADD";
  btn.addEventListener("click", () => activateCounter(container, productName, price));
  container.appendChild(btn);
}

// Render counter (+/-)
function renderCounter(container, productName, price, quantity) {
  container.innerHTML = `
    <div class="counter">
      <button class="decrease">-</button>
      <span class="count">${quantity}</span>
      <button class="increase">+</button>
    </div>
  `;
  const decreaseBtn = container.querySelector(".decrease");
  const increaseBtn = container.querySelector(".increase");

  decreaseBtn.addEventListener("click", () => changeQuantity(container, productName, price, -1));
  increaseBtn.addEventListener("click", () => changeQuantity(container, productName, price, 1));
}

// Activate counter on ADD
function activateCounter(container, productName, price) {
  renderCounter(container, productName, price, 1);
  updateCartBackend(productName, price, 1);
}

// Change quantity
async function changeQuantity(container, productName, price, delta) {
  const countEl = container.querySelector(".count");
  let quantity = parseInt(countEl.textContent) + delta;

  if (quantity <= 0) {
    await removeFromCartBackend(productName);
    renderAddButton(container, productName, price);
  } else {
    await updateCartBackend(productName, price, quantity);
    countEl.textContent = quantity;
  }
}

// Update backend
async function updateCartBackend(productName, price, quantity) {
  try {
    await fetch("/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ product_name: productName, price, quantity })
    });
  } catch (err) {
    console.error("❌ Cart update error:", err);
  }
}

// Remove item from backend
async function removeFromCartBackend(productName) {
  try {
    await fetch("/cart", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ product_name: productName })
    });
  } catch (err) {
    console.error("❌ Cart delete error:", err);
  }
}

// Go to order page
function goNext() {
  window.location.href = "/order";
}
