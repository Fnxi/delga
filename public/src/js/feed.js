var shareImageButton = document.getElementById("share-image-button");
var createPostArea = document.getElementById("create-post");
var sharedMomentsArea = document.getElementById("shared-moments");
var closeCreatePostModalButton = document.getElementById(
  "close-create-post-modal-btn",
);
var url = "https://mobileconnect-eadec-default-rtdb.firebaseio.com/post.json";
var networkDataReceived = false;
var form = document.querySelector("form");
var titleInput = document.getElementById("title");
var locationInput = document.getElementById("location");
var deferredPrompt;
var imageInput = document.getElementById("image-input");
var captureImageButton = document.getElementById("capture-image-btn");
var imagePreview = document.getElementById("image-preview");
var cameraStatus = document.getElementById("camera-status");
var capturedImage;
var DEFAULT_POST_IMAGE =
  "https://firebasestorage.googleapis.com/v0/b/mobileconnect-eadec.appspot.com/o/sf-boat.jpg?alt=media&token=3e1c7d8b-5a2e-4f6b-a9c0-1d8f3e5c6b9a";

function requestImmediateSync() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  navigator.serviceWorker.ready.then(function (registration) {
    var worker = navigator.serviceWorker.controller || registration.active;
    if (worker) {
      worker.postMessage({ type: "SYNC_NOW" });
    }
  });
}

function openCreatePostModal() {
  createPostArea.style.display = "block";
  createPostArea.style.transform = "translateY(0)";
  if (deferredPrompt) {
    deferredPrompt.prompt();
    
    deferredPrompt.userChoice.then(function (choiceResult) {
      console.log(choiceResult.outcome);
      if (choiceResult.outcome === "dismissed") {
        console.log("User cancelled installation");
      } else {
        console.log("User added to home screen");
      }
    });
    deferredPrompt = null;
  }
}
shareImageButton.addEventListener("click", function () {
  openCreatePostModal();
});

closeCreatePostModalButton.addEventListener("click", function () {
  createPostArea.style.display = "none";
});

captureImageButton.addEventListener("click", function () {
  imageInput.click();
});

function resizeImage(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function (event) {
      var image = new Image();
      image.onload = function () {
        var maxSize = 640;
        var scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      image.onerror = reject;
      image.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

imageInput.addEventListener("change", function () {
  var file = imageInput.files[0];
  if (!file) {
    return;
  }

  cameraStatus.textContent = "Procesando foto...";
  resizeImage(file).then(function (imageData) {
    capturedImage = imageData;
    imagePreview.src = imageData;
    imagePreview.hidden = false;
    cameraStatus.textContent = "Foto lista para publicar";
  }).catch(function () {
    capturedImage = undefined;
    imagePreview.hidden = true;
    cameraStatus.textContent = "No se pudo procesar la foto";
  });
});

function createPost() {
  return {
    id: new Date().toISOString(),
    title: titleInput.value,
    location: locationInput.value,
    image: capturedImage || DEFAULT_POST_IMAGE,
  };
}

function clearCards() {
  while (sharedMomentsArea.hasChildNodes()) {
    sharedMomentsArea.removeChild(sharedMomentsArea.lastChild);
  }
}

function createCard(data) {
  var cardWrapper = document.createElement("div");
  cardWrapper.className = "shared-moment-card mdl-card mdl-shadow--2dp";
  var cardTitle = document.createElement("div");
  cardTitle.className = "mdl-card__title";
  cardTitle.style.backgroundImage = "url('" + data.image + "')";
  cardTitle.style.backgroundSize = "cover";
  cardTitle.style.height = "180px";
  cardWrapper.appendChild(cardTitle);

  var cardTitleTextElement = document.createElement("h2");
  cardTitleTextElement.className = "mdl-card__title-text";
  cardTitleTextElement.textContent = data.title;
  cardTitle.appendChild(cardTitleTextElement);

  var cardSupportingText = document.createElement("div");
  cardSupportingText.className = "mdl-card__supporting-text";
  cardSupportingText.textContent = data.location;
  cardSupportingText.style.textAlign = "center";
  cardWrapper.appendChild(cardSupportingText);

  var componentHandler = window.componentHandler;
  if (componentHandler) {
    componentHandler.upgradeElement(cardWrapper);
  }
  sharedMomentsArea.appendChild(cardWrapper);
}

function updateUI(data) {
  clearCards();
  for (var key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      createCard(data[key]);
    }
  }
}

function sendData(post) {
  fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(post),
  }).then(function (res) {
    if (!res.ok) {
      throw new Error("No se pudo enviar la publicacion.");
    }
    console.log("Sent data", res);
    return fetch(url);
  }).then(function (res) {
    return res.json();
  }).then(function (data) {
    updateUI(data || {});
  }).catch(function (error) {
    console.error("No se pudo enviar la publicacion.", error);
  });
}
form.addEventListener("submit", function (event) {
  event.preventDefault();
  if (titleInput.value.trim() === "" || locationInput.value.trim() === "") {
    alert("Please enter valid data!");
    return;
  }
  closeCreatePostModalButton.click();
  var post = createPost();
  if ("serviceWorker" in navigator && "SyncManager" in window) {
    navigator.serviceWorker.ready.then(function (sw) {
      writeData("sync-posts", post)
        .then(function () {
          return sw.sync.register("sync-new-posts");
        })
        .then(function () {
          var snackbarContainer = document.getElementById("confirmation-toast");
          var data = { message: "Your Post was saved for syncing!" };
          console.log("[Sync] Publicacion guardada en la cola local.", post.id);
          requestImmediateSync();
          if (snackbarContainer.MaterialSnackbar) {
            snackbarContainer.MaterialSnackbar.showSnackbar(data);
          }
        })
        .catch(function (err) {
          console.log(err);
        });
    });
  } else {
    sendData(post);
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("online", function () {
    console.log("[Sync] Conexion recuperada. Revisando publicaciones pendientes.");
    requestImmediateSync();
  });

  if (navigator.connection) {
    navigator.connection.addEventListener("change", function () {
      if (navigator.onLine) {
        requestImmediateSync();
      }
    });
  }

  navigator.serviceWorker.addEventListener("message", function (event) {
    if (!event.data) {
      return;
    }

    if (event.data.type === "SYNC_STARTED") {
      console.log("[Sync] Enviando " + event.data.count + " publicacion(es) pendiente(s).");
    }

    if (event.data.type === "SYNC_DONE") {
      console.log("[Sync] Publicaciones enviadas correctamente.");
      fetch(url)
        .then(function (res) {
          return res.json();
        })
        .then(function (data) {
          updateUI(data || {});
        });
    }

    if (event.data.type === "SYNC_FAILED") {
      console.warn("[Sync] No hay conexion o el servidor rechazo el envio. Se reintentara.");
    }
  });

  if (navigator.onLine) {
    requestImmediateSync();
  }

}

fetch(url)
  .then(function (res) {
    return res.json();
  })
  .then(function (data) {
    networkDataReceived = true;
    console.log("From web", data);
    updateUI(data || {});
  })
  .catch(function (error) {
    console.warn("No se pudieron obtener las publicaciones de la red.", error);
  });

if ("caches" in window) {
  caches.match(url).then(function (response) {
    if (!response) {
      return;
    }

    return response.json().then(function (data) {
      if (!networkDataReceived) {
        console.log("From cache", data);
        updateUI(data || {});
      }
    });
  });
  if ("indexedDB" in window && typeof readAllData === "function") {
    readAllData("posts").then(function (data) {
      if (!networkDataReceived) {
        console.log("From cache", data);
        updateUI(data || {});
      }
    });
  }
}
