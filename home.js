(function () {
  const navbar = document.getElementById("lhNavbar");
  const orderNowBtn = document.getElementById("lhOrderNowBtn");
  const cartBadge = document.getElementById("lhCartBadge");

  const categoryButtons = Array.from(document.querySelectorAll(".lh-cat"));
  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-redirect") || "menu.html";
      window.location.href = target;
    });
  });

  if (orderNowBtn) {
    orderNowBtn.addEventListener("click", () => {
      window.location.href = "menu.html";
    });
  }

  // Carousel
  const track = document.getElementById("lhCarouselTrack");
  const dots = Array.from(document.querySelectorAll(".lh-dot"));
  let index = 0;
  let timer = null;

  function goTo(i) {
    index = (i + dots.length) % dots.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d) => d.classList.toggle("active", Number(d.getAttribute("data-index")) === index));
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", () => goTo(Number(dot.getAttribute("data-index"))));
  });

  if (dots.length && track) {
    goTo(0);
    timer = setInterval(() => goTo(index + 1), 4200);
  }

  // Sticky navbar
  function onScroll() {
    const y = window.scrollY || 0;
    if (!navbar) return;
    navbar.classList.toggle("scrolled", y > 20);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function money(n) {
    const num = Number(n);
    if (Number.isNaN(num)) return "$0.00";
    return `$${num.toFixed(2)}`;
  }

  async function safeJson(res) {
    try {
      return await res.json();
    } catch {
      return { success: false, message: "Invalid JSON response." };
    }
  }

  async function fetchFeatured() {
    const container = document.getElementById("lhFeatured");
    if (!container) return;

    // Minimal preview: 3 cards
    const fallback = [
      { name: "Margherita Pizza", price: 14.49, image: "https://images.unsplash.com/photo-1601924638867-3ec1d7c5fa9b" },
      { name: "Classic Cheeseburger", price: 12.99, image: "https://images.unsplash.com/photo-1550547660-d9450f859349" },
      { name: "Veg Hakka Noodles", price: 11.75, image: "https://images.unsplash.com/photo-1598514982902-d72db3a45fda" }
    ];

    try {
      const res = await fetch("php/get_menu.php", { method: "GET" });
      const data = await safeJson(res);
      const menu = data && data.success ? (data.data || []) : [];
      const chosen = menu.slice(0, 3).map((d) => ({
        name: d.name || "Dish",
        price: d.price || 0,
        image: d.image || ""
      }));
      const list = chosen.length ? chosen : fallback;

      container.innerHTML = list
        .map(
          (dish) => `
            <div class="lh-dish-preview">
              <div class="lh-dish-media" style="background-image:url('${dish.image || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1"}')"></div>
              <div class="lh-dish-body">
                <div class="lh-dish-name" title="${dish.name}">${dish.name}</div>
                <div class="lh-dish-price">${money(dish.price)}</div>
                <a class="lh-dish-btn" href="menu.html">View Menu</a>
              </div>
            </div>
          `
        )
        .join("");
    } catch {
      container.innerHTML = fallback
        .map(
          (dish) => `
          <div class="lh-dish-preview">
            <div class="lh-dish-media" style="background-image:url('${dish.image}')"></div>
            <div class="lh-dish-body">
              <div class="lh-dish-name" title="${dish.name}">${dish.name}</div>
              <div class="lh-dish-price">${money(dish.price)}</div>
              <a class="lh-dish-btn" href="menu.html">View Menu</a>
            </div>
          </div>
        `
        )
        .join("");
    }
  }

  async function fetchCartCount() {
    if (!cartBadge) return;
    try {
      const res = await fetch("php/view_cart.php", { method: "GET", credentials: "include" });
      const data = await safeJson(res);
      if (!data || !data.success) return;
      const items = Array.isArray(data.data) ? data.data : [];
      const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
      cartBadge.textContent = String(totalQty);
    } catch {
      // keep default 0
    }
  }

  fetchFeatured();
  fetchCartCount();
})();

