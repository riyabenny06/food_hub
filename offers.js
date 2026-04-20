(function () {
  const navbar = document.getElementById("oNavbar");
  const heroOffersEl = document.getElementById("oHeroOffers");
  const dealsGridEl = document.getElementById("oDealsGrid");
  const cartBadge = document.getElementById("oCartBadge");

  function safeJson(res) {
    return res
      .json()
      .catch(() => ({ success: false, message: "Invalid server response." }));
  }

  function setNavbarSticky() {
    function onScroll() {
      const y = window.scrollY || 0;
      if (!navbar) return;
      navbar.classList.toggle("scrolled", y > 20);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function offerImageFor(title) {
    const t = String(title || "").toLowerCase();
    if (t.includes("biryani")) return "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d";
    if (t.includes("pizza")) return "https://images.unsplash.com/photo-1548365328-8b849e7c1f8b";
    if (t.includes("burger")) return "https://images.unsplash.com/photo-1568901346375-23c9450c58cd";
    if (t.includes("pasta")) return "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe";
    return "https://images.unsplash.com/photo-1604908554023-0b9ef7b9a3c5";
  }

  function offerTagFor(offer) {
    const discount = Number(offer.discount);
    if (!Number.isNaN(discount) && discount > 0) return `${discount.toFixed(0)}% OFF`;
    return "Limited Deal";
  }

  function renderHeroOffers(offers) {
    const list = offers && offers.length ? offers : [];
    const fallback = [
      { title: "50% OFF on Biryani", description: "Get 50% off on selected biryani specials.", discount: 50 },
      { title: "Buy 1 Get 1 Pizza", description: "Order now and get the perfect second slice offer.", discount: 25 },
      { title: "Free Delivery", description: "Free delivery on eligible orders over $30.", discount: 0 }
    ];
    const chosen = list.length ? list.slice(0, 3) : fallback;

    heroOffersEl.innerHTML = chosen
      .map((of) => {
        const img = offerImageFor(of.title);
        const tag = offerTagFor(of);
        return `
          <div class="o-hero-offer">
            <div class="o-hero-media" style="background-image:url('${img}')"></div>
            <div class="o-hero-body">
              <span class="o-hero-tag">⚡ ${tag}</span>
              <h3 class="o-hero-title">${of.title}</h3>
              <p class="o-hero-desc">${of.description || ""}</p>
              <button type="button" class="o-hero-btn" data-order-now="menu.html">Order Now</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderDealsGrid(offers) {
    const list = offers && offers.length ? offers : [];
    const fallback = [
      { title: "20% OFF on Burgers", description: "Flat discount on select burger items.", discount: 20 },
      { title: "Free Delivery", description: "Free delivery on orders above $30.", discount: 0 },
      { title: "Seasonal Deal", description: "Limited-time discount on chef picks.", discount: 15 },
      { title: "Hot Pizza Combos", description: "Save on combos with extra cheese.", discount: 18 },
      { title: "Noodles Week", description: "Neon deals on all noodle favorites.", discount: 12 }
    ];
    const chosen = list.length ? list : fallback;
    const top = chosen.slice(0, 6);

    dealsGridEl.innerHTML = top
      .map((of) => {
        const img = offerImageFor(of.title);
        return `
          <div class="o-deal-card">
            <div class="o-deal-img" style="background-image:url('${img}')"></div>
            <div class="o-deal-body">
              <div class="o-deal-title">${of.title}</div>
              <div class="o-deal-desc">${of.description || ""}</div>
              <button class="o-deal-btn" type="button" data-order-now="menu.html">Order Now</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function updateCartBadge() {
    if (!cartBadge) return;
    try {
      const res = await fetch("php/view_cart.php", { method: "GET", credentials: "include" });
      if (res.status === 401) {
        cartBadge.textContent = "0";
        return;
      }
      const data = await safeJson(res);
      if (!data.success) {
        cartBadge.textContent = "0";
        return;
      }
      const items = Array.isArray(data.data) ? data.data : [];
      const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
      cartBadge.textContent = String(totalQty);
    } catch {
      cartBadge.textContent = "0";
    }
  }

  async function fetchOffers() {
    const res = await fetch("php/get_offers.php", { method: "GET" });
    const data = await safeJson(res);
    if (!data.success) throw new Error(data.message || "Failed to load offers.");
    return Array.isArray(data.data) ? data.data : [];
  }

  function wireOrderButtons() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-order-now]");
      if (!btn) return;
      const target = btn.getAttribute("data-order-now") || "menu.html";
      window.location.href = target;
    });
  }

  setNavbarSticky();
  wireOrderButtons();
  updateCartBadge();

  fetchOffers()
    .then((offers) => {
      renderHeroOffers(offers);
      renderDealsGrid(offers);
    })
    .catch(() => {
      renderHeroOffers([]);
      renderDealsGrid([]);
    });
})();

