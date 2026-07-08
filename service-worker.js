"use strict";

var CACHE_NAME = "camino33-v1";
var FONT_CACHE_NAME = "camino33-fonts-v1";

var ARCHIVOS_ESTATICOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ARCHIVOS_ESTATICOS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(
        nombres
          .filter(function (nombre) {
            return nombre !== CACHE_NAME && nombre !== FONT_CACHE_NAME;
          })
          .map(function (nombre) {
            return caches.delete(nombre);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function esGoogleFonts(url) {
  return url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
}

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);

  if (event.request.method !== "GET") return;

  if (esGoogleFonts(url)) {
    event.respondWith(
      caches.open(FONT_CACHE_NAME).then(function (cache) {
        return cache.match(event.request).then(function (respuestaCache) {
          var buscarEnRed = fetch(event.request, { mode: "no-cors" }).then(function (respuestaRed) {
            if (respuestaRed && (respuestaRed.status === 200 || respuestaRed.type === "opaque")) {
              cache.put(event.request, respuestaRed.clone());
            }
            return respuestaRed;
          }).catch(function () {
            return respuestaCache;
          });
          return respuestaCache || buscarEnRed;
        });
      })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request).then(function (respuestaCache) {
        if (respuestaCache) return respuestaCache;
        return fetch(event.request).then(function (respuestaRed) {
          return caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, respuestaRed.clone());
            return respuestaRed;
          });
        }).catch(function () {
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
      })
    );
  }
});
