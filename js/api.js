(function (global) {
  var TOKEN_KEY = "dlms_token";
  var USER_KEY = "dlms_user";

  function getLoginUrl() {
    var path = global.location.pathname || "";
    if (path.includes("/admin-login/") || path.includes("/member-login/")) {
      return "../../Login/login.html";
    }
    if (path.includes("/Login/") || path.includes("/register/")) {
      return "../Login/login.html";
    }
    return "Login/login.html";
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function getUser() {
    try {
      var raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    // Remove legacy plaintext keys if present
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPassword");
    localStorage.removeItem("userRole");
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPassword");
    localStorage.removeItem("userRole");
  }

  function ensureToastStyles() {
    if (document.getElementById("dlms-toast-styles")) return;
    var style = document.createElement("style");
    style.id = "dlms-toast-styles";
    style.textContent =
      ".dlms-toast-container{position:fixed;top:72px;right:20px;z-index:2000;display:flex;flex-direction:column;gap:8px;max-width:360px;width:calc(100% - 40px);pointer-events:none}" +
      ".dlms-toast{pointer-events:auto;padding:12px 16px;border-radius:8px;color:#fff;font-size:.92rem;font-weight:500;box-shadow:0 8px 24px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:space-between;gap:12px;animation:dlmsFadeIn .2s ease}" +
      ".dlms-toast-success{background:#198754}.dlms-toast-danger{background:#dc3545}.dlms-toast-warning{background:#d97706}.dlms-toast-info{background:#0d6efd}" +
      ".dlms-toast-close{background:none;border:0;color:#fff;font-size:1.1rem;line-height:1;cursor:pointer;opacity:.85}" +
      ".dlms-toast-close:hover{opacity:1}" +
      "@keyframes dlmsFadeIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}";
    document.head.appendChild(style);
  }

  function showToast(message, type) {
    if (!document.body) return;
    ensureToastStyles();
    var container = document.getElementById("dlms-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "dlms-toast-container";
      container.className = "dlms-toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }

    var variant = ["success", "danger", "warning", "info"].includes(type) ? type : "info";
    var toast = document.createElement("div");
    toast.className = "dlms-toast dlms-toast-" + variant;

    var textSpan = document.createElement("span");
    textSpan.textContent = message;

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "dlms-toast-close";
    closeBtn.setAttribute("aria-label", "Close notification");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", function () {
      toast.remove();
    });

    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    setTimeout(function () {
      if (toast.parentNode) toast.remove();
    }, 4000);
  }

  function setButtonLoading(button, isLoading, loadingLabel) {
    if (!button) return;
    if (isLoading) {
      if (!button.dataset.originalText) {
        button.dataset.originalText = button.innerHTML;
      }
      button.disabled = true;
      button.textContent = loadingLabel || "Please wait...";
    } else {
      button.disabled = false;
      if (button.dataset.originalText) {
        button.innerHTML = button.dataset.originalText;
      }
    }
  }

  function renderPagination(container, pagination, onPageChange) {
    if (!container) return;
    container.innerHTML = "";
    if (!pagination || pagination.totalPages <= 1) return;

    var nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Table pagination");
    nav.className = "d-flex justify-content-between align-items-center mt-2 flex-wrap gap-2";

    var info = document.createElement("small");
    info.className = "text-muted";
    info.textContent =
      "Page " + pagination.page + " of " + pagination.totalPages + " (" + pagination.total + " records)";

    var ul = document.createElement("ul");
    ul.className = "pagination pagination-sm mb-0";

    function addPageItem(label, targetPage, disabled, active) {
      var li = document.createElement("li");
      li.className = "page-item" + (disabled ? " disabled" : "") + (active ? " active" : "");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-link";
      btn.textContent = label;
      if (!disabled && !active) {
        btn.addEventListener("click", function () {
          onPageChange(targetPage);
        });
      }
      li.appendChild(btn);
      ul.appendChild(li);
    }

    addPageItem("Prev", pagination.page - 1, pagination.page <= 1, false);
    for (var p = 1; p <= pagination.totalPages; p++) {
      if (
        p === 1 ||
        p === pagination.totalPages ||
        Math.abs(p - pagination.page) <= 1
      ) {
        addPageItem(String(p), p, false, p === pagination.page);
      } else if (ul.lastChild && ul.lastChild.textContent !== "...") {
        addPageItem("...", p, true, false);
      }
    }
    addPageItem("Next", pagination.page + 1, pagination.page >= pagination.totalPages, false);

    nav.appendChild(info);
    nav.appendChild(ul);
    container.appendChild(nav);
  }

  async function request(endpoint, options) {
    var opts = options ? Object.assign({}, options) : {};
    var base = (global.APP_CONFIG && global.APP_CONFIG.API_BASE_URL) || "/api";
    var url = endpoint.startsWith("http") ? endpoint : base + endpoint;
    var headers = Object.assign({}, opts.headers || {});
    var token = getToken();

    if (token && !headers.Authorization) {
      headers.Authorization = "Bearer " + token;
    }

    var isFormData = typeof FormData !== "undefined" && opts.body instanceof FormData;
    if (opts.body && !isFormData && typeof opts.body === "object") {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }

    opts.headers = headers;
    opts.credentials = "include";

    var response = await fetch(url, opts);
    var data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (response.status === 401 && !endpoint.startsWith("/auth/login") && !endpoint.startsWith("/auth/register")) {
      clearSession();
      if (!global.location.pathname.includes("/Login/")) {
        global.location.replace(getLoginUrl());
      }
    }

    if (!response.ok) {
      var errMsg = (data && data.message) || "Request failed (" + response.status + ")";
      var err = new Error(errMsg);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  async function logout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch {
      // Clear local session even if request fails
    }
    clearSession();
    global.location.replace(getLoginUrl());
  }

  function resolveAssetUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    var origin = (global.APP_CONFIG && global.APP_CONFIG.API_ORIGIN) || "";
    return origin + path;
  }

  global.apiService = {
    getToken: getToken,
    getUser: getUser,
    setSession: setSession,
    clearSession: clearSession,
    request: request,
    logout: logout,
    showToast: showToast,
    setButtonLoading: setButtonLoading,
    renderPagination: renderPagination,
    resolveAssetUrl: resolveAssetUrl,
    getLoginUrl: getLoginUrl,
  };
})(window);
