(function () {
  const navbar = document.getElementById("cNavbar");
  const cartBadge = document.getElementById("cCartBadge");
  const form = document.getElementById("cContactForm");
  const msg = document.getElementById("cFormMsg");
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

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

  function setMessage(text, ok) {
    if (!msg) return;
    msg.textContent = text || "";
    msg.style.color = ok ? "rgba(210,255,220,0.95)" : "rgba(255,190,190,0.95)";
  }

  function validate() {
    if (!form) return false;
    const name = form.elements["name"].value.trim();
    const email = form.elements["email"].value.trim();
    const message = form.elements["message"].value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!name || !email || !message) return false;
    if (!emailOk) return false;
    return true;
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validate()) {
        setMessage("Please fill out all fields with a valid email.", false);
        return;
      }

      const name = form.elements["name"].value.trim();
      const email = form.elements["email"].value.trim();
      const message = form.elements["message"].value.trim();

      if (submitBtn) submitBtn.disabled = true;
      setMessage("Sending...", true);

      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      fd.append("message", message);

      try {
        const res = await fetch("php/submit_message.php", { method: "POST", credentials: "include", body: fd });
        const data = await safeJson(res);
        if (!data.success) {
          setMessage(data.message || "Failed to send message.", false);
          return;
        }
        setMessage(data.message || "Message sent successfully!", true);
        form.reset();
      } catch {
        setMessage("Could not connect to server.", false);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  setNavbarSticky();
  updateCartBadge();
})();

