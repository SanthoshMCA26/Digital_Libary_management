document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("registerForm");
  const submitBtn = document.getElementById("registerSubmitBtn") || registerForm?.querySelector('button[type="submit"]');
  const feedback = document.getElementById("registerFeedback");

  if (!registerForm) {
    console.error("Error: registerForm not found on this page.");
    return;
  }

  const mobileInput = document.getElementById("mobile");
  if (mobileInput) {
    mobileInput.addEventListener("input", () => {
      mobileInput.value = mobileInput.value.replace(/\D/g, "").slice(0, 10);
    });
  }

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const firstName = document.getElementById("userName").value.trim();
    const lastName = document.getElementById("last").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value.trim();
    const mobile = document.getElementById("mobile").value.trim();
    const gender = document.getElementById("gender").value;

    function showError(msg) {
      if (feedback) {
        feedback.style.color = "#dc3545";
        feedback.textContent = msg;
      }
      window.apiService.showToast(msg, "warning");
    }

    if (!firstName || !email || !password || !mobile) {
      showError("Please fill in all required fields!");
      return;
    }

    if (!/^\d{10}$/.test(mobile)) {
      showError("Enter exactly 10 digits for contact number.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showError("Please enter a valid email address.");
      return;
    }

    const passRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passRegex.test(password)) {
      showError("Password must be 8+ chars, include uppercase, number, and special character.");
      return;
    }

    if (feedback) feedback.textContent = "";
    window.apiService.setButtonLoading(submitBtn, true, "Creating account...");

    try {
      const data = await window.apiService.request("/auth/register", {
        method: "POST",
        body: { firstName, lastName, email, password, mobile, gender },
      });

      if (feedback) {
        feedback.style.color = "#198754";
        feedback.textContent = data.message || "Account created successfully!";
      }
      window.apiService.showToast(data.message || "Account created successfully!", "success");
      setTimeout(() => {
        window.location.href = "../Login/login.html";
      }, 900);
    } catch (error) {
      showError(error.message || "Registration failed.");
      window.apiService.setButtonLoading(submitBtn, false);
    }
  });
});
