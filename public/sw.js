importScripts("/src/js/idb.js");
importScripts("/src/js/utility.js");
var CACHE_STATIC_NAME = "static-v16";
var CACHE_DYNAMIC_NAME = "dynamic-v6";
var FIREBASE_POSTS_URL =
  "https://mobileconnect-eadec-default-rtdb.firebaseio.com/post.json";
var syncInProgress;
var STATIC_FILES = [
  "/",
  "/index.html",
  "/manifest.json",
  "/src/js/app.js",
  "/src/js/feed.js",
  "/src/css/app.css",
  "/src/css/feed.css",
  "/src/css/help.css",
  "/src/images/ae.jpg",
  "/src/images/icons/uteqgram-icon.svg",
  "/offline.html",
];
var EXTERNAL_APP_SHELL_FILES = [
  "https://fonts.googleapis.com/css?family=Roboto:400,700",
  "https://fonts.googleapis.com/icon?family=Material+Icons",
  "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.min.js",
];
self.addEventListener("install", function (event) {
  console.log("[Service Worker] Installing Service Worker ...", event);
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_STATIC_NAME).then(function (cache) {
      console.log("[Service Worker] Precaching App Shell");
      return cache.addAll(STATIC_FILES).then(function () {
        // CDN assets improve the offline UI but must not block installation.
        return Promise.all(
          EXTERNAL_APP_SHELL_FILES.map(function (file) {
            return cache.add(file).catch(function () {
              return undefined;
            });
          }),
        );
      });
    }),
  );
});
self.addEventListener("activate", function (event) {
  console.log("[Service Worker] Activating Service Worker ...", event);
  event.waitUntil(
    caches.keys().then(function (keyList) {
      return Promise.all(
        keyList.map(function (key) {
          if (key !== CACHE_STATIC_NAME && key !== CACHE_DYNAMIC_NAME) {
            return caches.delete(key);
          }
        }),
      );
    }).then(function () {
      return self.clients.claim();
    }),
  );
});

function isInArray(string, array) {
  var cachePath;
  if (string.indexOf(self.origin) === 0) {
    console.log("matched ", string);
    cachePath = string.substring(self.origin.length);
  } else {
    cachePath = string;
  }
  return array.indexOf(cachePath) > -1;
}

self.addEventListener("fetch", function (event) {
  var requestUrl = new URL(event.request.url);
  // Browser extensions use unsupported schemes such as chrome-extension:.
  if (
    event.request.method !== "GET" ||
    (requestUrl.protocol !== "http:" && requestUrl.protocol !== "https:")
  ) {
    return;
  }

  var url = FIREBASE_POSTS_URL;
  if (event.request.url.indexOf(url) > -1) {
    var fetchResponse = fetch(event.request);
    var cacheResponse = fetchResponse.then(function (res) {
      return caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
        return cache.put(event.request, res.clone());
      });
    });
    var storePosts = fetchResponse
      .then(function (res) {
        return res.clone().json();
      })
      .then(function (data) {
        return clearAllData("posts").then(function () {
          return Promise.all(
            Object.keys(data || {}).map(function (key) {
              data[key].id = data[key].id || key;
              return writeData("posts", data[key]);
            }),
          );
        });
      });
    event.waitUntil(
      Promise.all([cacheResponse, storePosts]).catch(function () {
        return undefined;
      }),
    );
    event.respondWith(
      fetchResponse.catch(function () {
        return caches.match(event.request).then(function (response) {
          return response || Response.error();
        });
      }),
    );
  } else if (isInArray(event.request.url, STATIC_FILES)) {
    event.respondWith(
      caches.match(event.request).then(function (response) {
        return response || fetch(event.request);
      }),
    );
  } else {
    event.respondWith(
      caches.match(event.request).then(function (response) {
        if (response) {
          return response;
        } else {
          return fetch(event.request)
            .then(function (res) {
              return caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
                cache.put(event.request.url, res.clone());
                return res;
              });
            })
            .catch(function (err) {
              return caches.open(CACHE_STATIC_NAME).then(function (cache) {
                if (event.request.headers.get("accept").includes("text/html")) {
                  return cache.match("/offline.html");
                }
                return Response.error();
              });
            });
        }
      }),
    );
  }
});

function notifyClients(message) {
  return self.clients.matchAll({ type: "window" }).then(function (clients) {
    clients.forEach(function (client) {
      client.postMessage(message);
    });
  });
}

function syncPosts() {
  var syncedPostsCount = 0;
  if (syncInProgress) {
    return syncInProgress;
  }

  syncInProgress = readAllData("sync-posts").then(function (posts) {
    console.log("[Sync] Sincronizando publicaciones pendientes:", posts.length);
    return notifyClients({ type: "SYNC_STARTED", count: posts.length }).then(function () {
      return posts;
    });
  }).then(function (posts) {
    syncedPostsCount = posts.length;
    return Promise.all(
      posts.map(function (post) {
        return fetch(FIREBASE_POSTS_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(post),
        }).then(function (response) {
          if (!response.ok) {
            throw new Error(
              "Firebase rechazo la publicacion (HTTP " + response.status + ").",
            );
          }
          return deleteItemFromData("sync-posts", post.id);
        });
      }),
    );
  }).then(function () {
    if (syncedPostsCount > 0 && self.Notification && Notification.permission === "granted") {
      return self.registration.showNotification("UTEQGram", {
        body: syncedPostsCount + " publicacion(es) sincronizada(s).",
        icon: "/src/images/icons/uteqgram-icon.svg",
        badge: "/src/images/icons/uteqgram-icon.svg",
        data: { url: "/" },
      }).then(function () {
        return notifyClients({ type: "SYNC_DONE" });
      });
    }
    return notifyClients({ type: "SYNC_DONE" });
  });

  return syncInProgress.then(function (result) {
    syncInProgress = undefined;
    return result;
  }, function (error) {
    syncInProgress = undefined;
    throw error;
  });
}

function notifySyncFailure(error) {
  console.warn("[Sync] El envio fallo y se reintentara.", error);
  return notifyClients({ type: "SYNC_FAILED" }).then(function () {
    throw error;
  });
}

self.addEventListener("sync", function (event) {
  if (event.tag === "sync-new-posts") {
    event.waitUntil(syncPosts().catch(notifySyncFailure));
  }
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SYNC_NOW") {
    event.waitUntil(syncPosts().catch(function (error) {
      console.warn("[Sync] No se pudo enviar inmediatamente.", error);
      return notifyClients({ type: "SYNC_FAILED" });
    }));
  }
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        if ("focus" in clientList[i]) {
          return clientList[i].focus();
        }
      }
      return clients.openWindow(event.notification.data.url || "/");
    }),
  );
});
