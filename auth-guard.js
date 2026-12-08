(function () {
  var loginUrl = new URL("Login/login.html", document.currentScript.src).href;
  var memberDashboardUrl = new URL("member-login/DashBoard page/Member-DashBoard.html", document.currentScript.src).href;
  var TOKEN_KEY = "dlms_token";
  var USER_KEY = "dlms_user";

  function clearAllAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPassword");
    localStorage.removeItem("userRole");
  }

  function getStoredUser() {
    try {
      var raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function checkRouteAccess(user) {
    var path = window.location.pathname || "";
    if (path.includes("/admin-login/") && user.role !== "admin") {
      document.documentElement.style.visibility = "hidden";
      window.location.replace(memberDashboardUrl);
      return false;
    }
    return true;
  }

  function redirectIfLoggedOut() {
    var token = localStorage.getItem(TOKEN_KEY);
    var user = getStoredUser();

    if (!token || !user || !user.role) {
      document.documentElement.style.visibility = "hidden";
      window.location.replace(loginUrl);
      return;
    }

    if (!checkRouteAccess(user)) {
      return;
    }

    document.documentElement.style.visibility = "";
  }

  async function verifySessionWithServer() {
    var token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    var base =
      (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL) ||
      (window.location && /^https?:$/i.test(window.location.protocol)
        ? window.location.origin + "/api"
        : "http://localhost:5000/api");

    try {
      var res = await fetch(base + "/auth/me", {
        headers: { Authorization: "Bearer " + token },
        credentials: "include",
      });
      if (!res.ok) {
        clearAllAuth();
        document.documentElement.style.visibility = "hidden";
        window.location.replace(loginUrl);
        return;
      }
      var data = await res.json();
      if (data && data.user) {
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        checkRouteAccess(data.user);
      }
    } catch {
      // Keep current cached state only if network temporarily unreachable
    }
  }

  redirectIfLoggedOut();
  window.addEventListener("DOMContentLoaded", verifySessionWithServer);
  window.addEventListener("pagehide", function () {
    document.documentElement.style.visibility = "hidden";
  });
  window.addEventListener("pageshow", redirectIfLoggedOut);

  document.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      var logoutLink = target instanceof Element ? target.closest("#logoutBtn") : null;
      if (!logoutLink) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      document.documentElement.style.visibility = "hidden";
      if (window.apiService && typeof window.apiService.logout === "function") {
        window.apiService.logout();
      } else {
        clearAllAuth();
        window.location.replace(loginUrl);
      }
    },
    true
  );
})();
