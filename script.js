const tabButtons = document.querySelectorAll(".tab-btn");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginButton = document.getElementById("loginButton");
const signupButton = document.getElementById("signupButton");
const loginMessage = document.getElementById("loginMessage");
const signupMessage = document.getElementById("signupMessage");

tabButtons.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabButtons.forEach((btn) => btn.classList.remove("active"));
    tab.classList.add("active");
  });
});

document.querySelectorAll(".toggle-password").forEach((button) => {
  button.addEventListener("click", () => {
    const passwordInput = button.parentElement.querySelector("input");
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    button.innerHTML = isPassword ? "&#128064;" : "&#128065;";
    button.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
  });
});

function setMessage(element, message, isError = true) {
  element.textContent = message;
  element.style.color = isError ? "#ffd3d3" : "#d9ffd8";
}

function setLoading(button, isLoading, defaultLabel) {
  button.disabled = isLoading;
  button.textContent = isLoading ? "Please wait..." : defaultLabel;
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  let data;
  try {
    data = await response.json();
  } catch (error) {
    data = { success: false, message: "Unexpected server response." };
  }
  return data;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (loginButton.disabled) return;

  setMessage(loginMessage, "", true);

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  setLoading(loginButton, true, "Login");

  try {
    const result = await postJson("php/login.php", { email, password });
    if (!result.success) {
      setMessage(loginMessage, result.message || "Login failed.", true);
      return;
    }

    setMessage(loginMessage, result.message || "Login successful. Redirecting...", false);
    window.setTimeout(() => {
      window.location.href = "home.html";
    }, 700);
  } catch (error) {
    setMessage(loginMessage, "Could not connect to server.", true);
  } finally {
    setLoading(loginButton, false, "Login");
  }
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (signupButton.disabled) return;

  setMessage(signupMessage, "", true);

  const payload = {
    name: document.getElementById("signupName").value.trim(),
    email: document.getElementById("signupEmail").value.trim(),
    password: document.getElementById("signupPassword").value,
    phone: document.getElementById("signupPhone").value.trim(),
    address: document.getElementById("signupAddress").value.trim()
  };

  setLoading(signupButton, true, "Sign Up");

  try {
    const result = await postJson("php/register.php", payload);
    if (!result.success) {
      setMessage(signupMessage, result.message || "Registration failed.", true);
      return;
    }

    setMessage(signupMessage, result.message || "Registration successful. Please login.", false);
    signupForm.reset();
  } catch (error) {
    setMessage(signupMessage, "Could not connect to server.", true);
  } finally {
    setLoading(signupButton, false, "Sign Up");
  }
});
