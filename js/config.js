(function (global) {
  var metaTag = document.querySelector('meta[name="api-base-url"]');
  var envBase = global.__ENV__ && global.__ENV__.API_BASE_URL;
  var metaBase = metaTag && metaTag.getAttribute("content");

  var defaultBase =
    global.location && /^https?:$/i.test(global.location.protocol)
      ? global.location.origin + "/api"
      : "http://localhost:5000/api";

  var apiBaseUrl = (envBase || metaBase || defaultBase).replace(/\/+$/, "");
  var apiOrigin = apiBaseUrl.replace(/\/api$/i, "");

  global.APP_CONFIG = Object.freeze({
    API_BASE_URL: apiBaseUrl,
    API_ORIGIN: apiOrigin,
  });
})(window);
