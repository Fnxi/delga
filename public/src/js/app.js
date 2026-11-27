function showNotification(message) {
    if (!('serviceWorker' in navigator) || Notification.permission !== 'granted') {
        return;
    }

    navigator.serviceWorker.ready.then(function(registration) {
        return registration.showNotification('UTEQGram', {
            body: message,
            icon: '/src/images/icons/uteqgram-icon.svg',
            badge: '/src/images/icons/uteqgram-icon.svg',
            data: { url: '/' }
        });
    });
}

function configureNotificationButtons() {
    var buttons = document.querySelectorAll('.enable-notifications');
    buttons.forEach(function(button) {
        button.addEventListener('click', function() {
            if (!('Notification' in window)) {
                alert('Este navegador no admite notificaciones.');
                return;
            }

            Notification.requestPermission().then(function(permission) {
                if (permission === 'granted') {
                    showNotification('Notificaciones activadas correctamente.');
                } else {
                    alert('No se concedió permiso para las notificaciones.');
                }
            });
        });
    });
}

if ('serviceWorker' in navigator && window.isSecureContext) {
    if ('PerformanceObserver' in window) {
        var resourceObserver = new PerformanceObserver(function(list) {
            list.getEntries().forEach(function(entry) {
                console.log('Fetch:', entry.name);
            });
        });
        resourceObserver.observe({ type: 'resource', buffered: true });
    }

    navigator.serviceWorker.addEventListener('message', function(event) {
        var data = event.data;
        if (data && data.type === 'SW_FETCH') {
            console.log('Fetch:', data.method, data.url);
        }
    });

    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js')
        .then(function(registration) {
            console.log('Service Worker registrado con éxito. Scope:', registration.scope);
            configureNotificationButtons();
        })
        .catch(function(error) {
            console.error('No se pudo registrar el Service Worker:', error);
        });
    });
} else {
    console.error('Los Service Workers requieren un contexto seguro. Usa http://localhost:8082 o HTTPS; una IP con HTTP no es segura.');
    configureNotificationButtons();
}
