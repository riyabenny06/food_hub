(function () {
  const navbar = document.getElementById("cartNavbar");
  const cartItemsEl = document.getElementById("cartItems");
  const emptyEl = document.getElementById("cartEmptyState");
  const cartBadge = document.getElementById("cartBadge");
  const cartCountText = document.getElementById("cartCountText");
  const cartTotalText = document.getElementById("cartTotalText");
  const placeOrderBtn = document.getElementById("placeOrderBtn");
  const placeOrderMsg = document.getElementById("placeOrderMsg");

  const PROFILE_BTN = document.getElementById("cartProfileBtn");
  if (PROFILE_BTN) {
    PROFILE_BTN.addEventListener("click", () => {
      window.location.href = "profile.html";
    });
  }

  function money(n) {
    const num = Number(n);
    if (Number.isNaN(num)) return "$0.00";
    return `$${num.toFixed(2)}`;
  }

  async function safeJson(res) {
    try {
      return await res.json();
    } catch (e) {
      return { success: false, message: "Unexpected server response." };
    }
  }

  function setEmptyState(show) {
    emptyEl.hidden = !show;
    cartItemsEl.innerHTML = "";
  }

  function setCartBadge(totalQty) {
    cartBadge.textContent = String(totalQty || 0);
  }

  function setTotals(totalQty, totalPrice) {
    cartCountText.textContent = String(totalQty || 0);
    cartTotalText.textContent = money(totalPrice || 0);
  }

  function renderItems(items) {
    cartItemsEl.innerHTML = "";
    if (!items || !items.length) return;

    const frag = document.createDocumentFragment();
    items.forEach((item) => {
      const foodId = item.food_id;
      const name = item.name || "Item";
      const img = item.image || "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe";
      const price = Number(item.price) || 0;
      const qty = Number(item.quantity) || 0;
      const lineTotal = Number(item.line_total) || price * qty;

      const card = document.createElement("div");
      card.className = "cart-item-card";
      card.setAttribute("data-food-id", String(foodId));

      card.innerHTML = `
        <div class="cart-item-img" style="background-image:url('${img}')"></div>

        <div class="cart-item-details">
          <div class="cart-item-name">${name}</div>
          <div class="cart-item-price">${money(price)} each</div>
        </div>

        <div class="cart-item-actions">
          <div class="qty-controls">
            <button class="qty-btn" type="button" data-action="minus" aria-label="Decrease quantity">-</button>
            <div class="qty-val" aria-label="Quantity">${qty}</div>
            <button class="qty-btn" type="button" data-action="plus" aria-label="Increase quantity">+</button>
          </div>

          <div class="subtot">Subtotal: ${money(lineTotal)}</div>

          <button class="remove-btn" type="button" data-action="remove" aria-label="Remove item">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M4 7h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"></path>
              <path d="M10 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"></path>
              <path d="M14 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"></path>
              <path d="M6 7l1 14h10l1-14" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"></path>
              <path d="M9 7V4h6v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"></path>
            </svg>
          </button>
        </div>
      `;

      frag.appendChild(card);
    });

    cartItemsEl.appendChild(frag);
  }

  async function fetchCart() {
    const res = await fetch("php/view_cart.php", { method: "GET", credentials: "include" });
    const data = await safeJson(res);
    if (!data.success) {
      if (res.status === 401) window.location.href = "index.html";
      throw new Error(data.message || "Failed to load cart.");
    }
    const items = data.data || [];
    const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
    const totalPrice = Number(data.cart_total) || items.reduce((sum, it) => sum + (Number(it.line_total) || 0), 0);
    return { items, totalQty, totalPrice };
  }

  async function postForm(url, payload) {
    const fd = new FormData();
    Object.entries(payload).forEach(([k, v]) => fd.append(k, String(v)));
    const res = await fetch(url, { method: "POST", credentials: "include", body: fd });
    return { res, data: await safeJson(res) };
  }

  async function updateQty(foodId, newQty) {
    // newQty > 0 means set quantity; newQty <= 0 means remove
    if (newQty <= 0) {
      const { data } = await postForm("php/remove_from_cart.php", { food_id: foodId });
      if (!data.success) throw new Error(data.message || "Failed to remove item.");
      return;
    }

    const { data } = await postForm("php/update_cart.php", { food_id: foodId, quantity: newQty });
    if (!data.success) throw new Error(data.message || "Failed to update quantity.");
  }

  function wireItemActions(itemsState) {
    cartItemsEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      if (!action) return;

      const card = btn.closest(".cart-item-card");
      if (!card) return;
      const foodId = card.getAttribute("data-food-id");
      if (!foodId) return;

      const qtyVal = card.querySelector(".qty-val");
      const currentQty = Number(qtyVal ? qtyVal.textContent : 1) || 1;

      // Basic prevent multiple submissions
      btn.disabled = true;

      try {
        if (action === "plus") {
          const { data } = await postForm("php/add_to_cart.php", { food_id: foodId, quantity: 1 });
          if (!data.success) throw new Error(data.message || "Failed to add.");
        } else if (action === "minus") {
          await updateQty(foodId, currentQty - 1);
        } else if (action === "remove") {
          await updateQty(foodId, 0);
        }

        const cart = await fetchCart();
        setCartBadge(cart.totalQty);
        setTotals(cart.totalQty, cart.totalPrice);
        if (!cart.items.length) setEmptyState(true);
        else {
          setEmptyState(false);
          renderItems(cart.items);
        }
      } catch (err) {
        // Minimal: keep UI unchanged; use order message area for cart errors
        placeOrderMsg.textContent = err && err.message ? err.message : "Could not update cart.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function placeOrder() {
    placeOrderBtn.disabled = true;
    placeOrderMsg.textContent = "";

    try {
      const res = await fetch("php/place_order.php", { method: "POST", credentials: "include" });
      const data = await safeJson(res);
      if (!data.success) {
        throw new Error(data.message || "Failed to place order.");
      }

      placeOrderMsg.style.color = "rgba(210,255,220,0.95)";
      placeOrderMsg.textContent = "Order placed successfully!";
      setTimeout(() => {
        window.location.href = "home.html";
      }, 900);
    } catch (err) {
      placeOrderMsg.style.color = "rgba(255,190,190,0.95)";
      placeOrderMsg.textContent = err && err.message ? err.message : "Could not place order.";
      placeOrderBtn.disabled = false;
    } finally {
      // If success, redirect will happen; if failure, button gets re-enabled above.
      if (!placeOrderBtn.disabled) placeOrderBtn.disabled = false;
    }
  }

  // Navbar sticky effect
  function wireNavbarSticky() {
    function onScroll() {
      const y = window.scrollY || 0;
      if (y > 20) navbar.classList.add("scrolled");
      else navbar.classList.remove("scrolled");
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  wireNavbarSticky();

  placeOrderBtn.addEventListener("click", placeOrder);

  // Initial load
  (async () => {
    try {
      const cart = await fetchCart();
      setCartBadge(cart.totalQty);
      setTotals(cart.totalQty, cart.totalPrice);

      if (!cart.items.length) {
        setEmptyState(true);
      } else {
        setEmptyState(false);
        renderItems(cart.items);
        wireItemActions(cart.items);
      }
    } catch (err) {
      setEmptyState(true);
      placeOrderMsg.style.color = "rgba(255,190,190,0.95)";
      placeOrderMsg.textContent = err && err.message ? err.message : "Could not load cart.";
    }
  })();
})();

