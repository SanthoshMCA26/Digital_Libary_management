document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const submitBtn = document.getElementById("loginSubmitBtn") || loginForm?.querySelector('button[type="submit"]');

  if (!loginForm) {
    console.error("Error: loginForm not found on this page.");
    return;
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const role = document.getElementById("role").value;
    const message = document.getElementById("message");

    if (email === "" || password === "" || role === "") {
      message.style.color = "red";
      message.textContent = "Please enter email, password, and select a role.";
      window.apiService.showToast("Please enter email, password, and select a role.", "warning");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      message.style.color = "red";
      message.textContent = "Please enter a valid email address.";
      window.apiService.showToast("Please enter a valid email address.", "warning");
      return;
    }

    message.textContent = "";
    window.apiService.setButtonLoading(submitBtn, true, "Logging in...");

    try {
      const data = await window.apiService.request("/auth/login", {
        method: "POST",
        body: { email, password, role },
      });

      window.apiService.setSession(data.token, data.user);
      message.style.color = "green";
      message.textContent = data.message || "Login successful! Redirecting...";
      window.apiService.showToast(data.message || "Login successful!", "success");

      setTimeout(() => {
        if (data.user.role === "admin") {
          window.location.href = "../admin-login/DashBoard page/DashBoard.html";
        } else {
          window.location.href = "../member-login/DashBoard page/Member-DashBoard.html";
        }
      }, 600);
    } catch (error) {
      message.style.color = "red";
      message.textContent = error.message || "Invalid email or password.";
      window.apiService.showToast(error.message || "Login failed.", "danger");
      window.apiService.setButtonLoading(submitBtn, false);
    }
  });
});

window.addEventListener("pageshow", () => {
  const loginForm = document.getElementById("loginForm");
  const message = document.getElementById("message");

  if (loginForm) {
    loginForm.reset();
  }

  if (message) {
    message.textContent = "";
  }
});
