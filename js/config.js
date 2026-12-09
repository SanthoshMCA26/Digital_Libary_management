(function (global) {
  var metaTag = document.querySelector('meta[name="api-base-url"]');
  var envBase = global.__ENV__ && global.__ENV__.API_BASE_URL;
  var metaBase = metaTag && metaTag.getAttribute("content");

  var location = global.location;
  var isHttp = location && /^https?:$/i.test(location.protocol);
  var isLocalHost =
    location &&
    /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])$/i.test(location.hostname);
  var defaultBase = "http://localhost:5000/api";
  if (isHttp && (!isLocalHost || location.port === "5000")) {
    defaultBase = location.origin + "/api";
  } else if (isHttp && isLocalHost) {
    defaultBase = location.protocol + "//" + location.hostname + ":5000/api";
  }

  var apiBaseUrl = (envBase || metaBase || defaultBase).replace(/\/+$/, "");
  var apiOrigin = apiBaseUrl.replace(/\/api$/i, "");

  global.APP_CONFIG = Object.freeze({
    API_BASE_URL: apiBaseUrl,
    API_ORIGIN: apiOrigin,
  });
})(window);
