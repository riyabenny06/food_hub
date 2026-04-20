(function () {
  const navbar = document.getElementById("mNavbar");
  const grid = document.getElementById("mMenuGrid");
  const empty = document.getElementById("mEmptyState");
  const cartBadge = document.getElementById("mCartBadge");

  const filterButtons = Array.from(document.querySelectorAll(".m-filter"));

  const categories = ["All", "Pizza", "Burger", "Noodles", "Biryani", "Desserts"];
  let allItems = [];
  let activeCategory = "All";

  function money(n) {
    const num = Number(n);
    if (Number.isNaN(num)) return "$0.00";
    return `$${num.toFixed(2)}`;
  }

  function starsHtml(rating) {
    const r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    let out = "";
    for (let i = 1; i <= 5; i++) {
      const filled = i <= r;
      out += `<svg viewBox="0 0 24 24" aria-hidden="true" style="opacity:${filled ? "1" : "0.25"}"><path d="M12 17.3 6.18 20.6l1.1-6.5L2.6 9.2l6.5-.95L12 2.3l2.9 5.95 6.5.95-4.68 4.9 1.1 6.5z"></path></svg>`;
    }
    return out;
  }

  function mapCategory(item) {
    const name = String(item.name || "").toLowerCase();
    const cat = String(item.category || "").toLowerCase();

    if (name.includes("pizza") || cat.includes("italian")) return "Pizza";
    if (name.includes("burger") || cat.includes("fast")) return "Burger";
    if (name.includes("noodle") || name.includes("noodles") || cat.includes("chinese")) return "Noodles";
    if (name.includes("biryani")) return "Biryani";
    if (name.includes("dessert") || name.includes("brownie") || name.includes("jamun") || name.includes("ice cream") || cat.includes("dessert")) {
      return "Desserts";
    }

    // If none match, keep original category as best-effort.
    if (cat.includes("dessert")) return "Desserts";
    if (cat.includes("biryani")) return "Biryani";

    return "All";
  }

  function setEmptyState(isEmpty) {
    empty.hidden = !isEmpty;
    grid.style.display = isEmpty ? "none" : "grid";
  }

  function render(items) {
    grid.innerHTML = "";
    if (!items.length) {
      setEmptyState(true);
      return;
    }
    setEmptyState(false);

    grid.innerHTML = items
      .map((item) => {
        const foodId = item.food_id;
        const img = item.image || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1";
        const name = item.name || "Food Item";
        const price = money(item.price);
        const rating = 3 + ((Number(foodId) || 1) % 3);
        return `
          <div class="m-card">
            <div class="m-img" style="background-image:url('${img}');"></div>
            <div class="m-body">
              <div class="m-name" title="${name}">${name}</div>
              <div class="m-price-row">
                <div class="m-price">${price}</div>
                <div class="m-stars" aria-label="Rating">${starsHtml(rating)}</div>
              </div>
              <button class="m-add-btn" type="button" data-food-id="${foodId}">
                Add to Cart
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function getFilteredItems() {
    if (activeCategory === "All") {
      return allItems;
    }
    return allItems.filter((it) => mapCategory(it) === activeCategory);
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-category") || "All";
      activeCategory = cat;
      filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      render(getFilteredItems());
    });
  });

  async function safeJson(res) {
    try {
      return await res.json();
    } catch {
      return { success: false, message: "Invalid server response." };
    }
  }

  async function fetchCartCount() {
    if (!cartBadge) return 0;
    try {
      const res = await fetch("php/view_cart.php", { method: "GET", credentials: "include" });
      if (res.status === 401) {
        cartBadge.textContent = "0";
        return 0;
      }
      const data = await safeJson(res);
      if (!data.success) {
        cartBadge.textContent = "0";
        return 0;
      }
      const items = Array.isArray(data.data) ? data.data : [];
      const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
      cartBadge.textContent = String(totalQty);
      return totalQty;
    } catch {
      cartBadge.textContent = "0";
      return 0;
    }
  }

  async function fetchMenu() {
    const res = await fetch("php/get_menu.php", { method: "GET" });
    const data = await safeJson(res);
    if (!data.success) throw new Error(data.message || "Failed to load menu.");
    const items = Array.isArray(data.data) ? data.data : [];
    allItems = items;
    render(getFilteredItems());
  }

  async function addToCart(foodId) {
    const fd = new FormData();
    fd.append("food_id", String(foodId));
    fd.append("quantity", "1");

    const res = await fetch("php/add_to_cart.php", { method: "POST", credentials: "include", body: fd });
    const data = await safeJson(res);
    if (!data.success) {
      if (res.status === 401) {
        window.location.href = "index.html";
        return;
      }
      throw new Error(data.message || "Could not add to cart.");
    }
    await fetchCartCount();
  }

  function wireAddButtons() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest(".m-add-btn");
      if (!btn) return;

      const foodId = btn.getAttribute("data-food-id");
      if (!foodId) return;
      if (btn.disabled) return;

      const original = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Adding...";

      try {
        await addToCart(foodId);
        btn.textContent = "Added!";
        setTimeout(() => (btn.textContent = original), 900);
      } catch (err) {
        btn.textContent = "Try again";
        setTimeout(() => (btn.textContent = original), 900);
        // eslint-disable-next-line no-alert
        alert(err?.message || "Could not add to cart.");
      } finally {
        btn.disabled = false;
      }
    });
  }

  function wireNavbarSticky() {
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (!navbar) return;
      navbar.classList.toggle("scrolled", y > 20);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  wireNavbarSticky();
  wireAddButtons();

  // Init
  fetchCartCount();
  fetchMenu().catch(() => {
    setEmptyState(true);
    empty.querySelector("h2").textContent = "Failed to load menu.";
    empty.querySelector("p").textContent = "Please try again later.";
  });
})();

