# Comparativa de tipos de aplicaciones y entorno de desarrollo

**Proyecto analizado:** UTEQGram  
**Fecha:** 31 de octubre de 2026

## 1. Tabla comparativa

| Tipo de aplicación | Definición | Características principales | Ventajas | Desventajas | Herramientas de desarrollo habituales |
| --- | --- | --- | --- | --- | --- |
| **Aplicación web** | Software que se ejecuta en un navegador y se accede mediante una URL, sin instalación obligatoria en el dispositivo. | Usa HTML, CSS y JavaScript; se aloja en un servidor; funciona en distintos sistemas operativos; normalmente requiere conexión. | Acceso inmediato desde cualquier navegador; una sola base de código; actualizaciones centralizadas; distribución sencilla. | Acceso limitado a capacidades nativas; depende del navegador y, por lo general, de la red; puede tener menor rendimiento que una aplicación nativa. | Visual Studio Code, HTML, CSS, JavaScript o TypeScript, React/Angular/Vue, Node.js, npm, navegadores y DevTools. |
| **Aplicación orientada a servicios (SOA o basada en servicios)** | Sistema compuesto por servicios independientes que exponen funciones de negocio mediante interfaces y protocolos de red. | Servicios desacoplados; comunicación mediante API REST, SOAP, gRPC o mensajería; contratos definidos; integración entre sistemas. | Reutilización de lógica; escalabilidad por servicio; integración de tecnologías heterogéneas; mantenimiento y despliegue independientes. | Mayor complejidad operativa; latencia de red; requiere seguridad, monitoreo y versionado de APIs; las transacciones distribuidas son difíciles. | Java/Spring Boot, .NET, Node.js/Express, Python/FastAPI, OpenAPI/Swagger, Postman, Docker, Kubernetes, RabbitMQ o Kafka. |
| **Aplicación móvil nativa** | Aplicación creada específicamente para un sistema operativo móvil y distribuida normalmente mediante su tienda oficial. | Código y componentes propios de Android o iOS; acceso completo a cámara, GPS, notificaciones y almacenamiento; se instala en el dispositivo. | Máximo rendimiento; experiencia de usuario coherente con la plataforma; acceso completo al hardware y uso offline sólido. | Se mantiene una base de código por plataforma; mayor tiempo y costo de desarrollo; publicación sujeta a revisión de las tiendas. | Android Studio con Kotlin/Java; Xcode con Swift/Objective-C; SDK de Android/iOS; emuladores y herramientas de prueba nativas. |
| **Aplicación multiplataforma** | Aplicación desarrollada desde una base de código compartida que se compila o ejecuta en varias plataformas, como Android, iOS y web. | Reutiliza interfaz y lógica; puede usar renderizado propio o puentes a controles nativos; admite complementos para capacidades del dispositivo. | Menor costo y tiempo de salida; consistencia funcional entre plataformas; equipo de desarrollo más compacto. | Rendimiento o apariencia nativa potencialmente menor en casos complejos; dependencia del framework; algunas APIs requieren código específico por plataforma. | Flutter/Dart, React Native/JavaScript o TypeScript, .NET MAUI/C#, Ionic/Capacitor, Expo, Android Studio y Xcode. |
| **Aplicación web progresiva (PWA)** | Aplicación web que incorpora capacidades similares a una app instalada mediante estándares web, especialmente Service Workers y un manifiesto web. | Instalable desde el navegador; cache y funcionamiento offline; actualizaciones web; diseño responsivo; puede usar notificaciones y almacenamiento local según el navegador. | Una base de código web; no exige tienda de aplicaciones; carga rápida; distribución por URL; experiencia offline y posibilidad de instalación. | Capacidades nativas y notificaciones con soporte desigual, sobre todo en iOS; requiere HTTPS; menor visibilidad en tiendas si no se empaqueta. | HTML, CSS, JavaScript/TypeScript, Service Workers, Web App Manifest, Cache Storage, IndexedDB, Workbox, Lighthouse y DevTools. |

## 2. Relación con el proyecto

UTEQGram es una **aplicación web con capacidades PWA de funcionamiento offline**. Se entrega desde el navegador, registra un Service Worker y almacena recursos para que la interfaz continúe disponible cuando la conexión falla. También consume un servicio remoto de Firebase para los datos de publicaciones. Para ser una PWA instalable completa, aún requiere incorporar y enlazar un Web App Manifest.

Elementos que sustentan esta clasificación:

| Elemento | Implementación en el proyecto | Finalidad |
| --- | --- | --- |
| Interfaz web | `public/index.html`, CSS y JavaScript del directorio `public/src/` | Presentar el feed y el formulario de publicaciones en el navegador. |
| Service Worker | `public/sw.js`, registrado desde `public/src/js/app.js` | Interceptar peticiones, precachear la interfaz y responder desde caché cuando sea posible. |
| Trabajo sin conexión | Cache Storage, página `public/offline.html` e IndexedDB | Mantener recursos estáticos y publicaciones disponibles si la red no responde. |
| Servicio remoto | Firebase Realtime Database: `https://mobileconnect-eadec-default-rtdb.firebaseio.com/post.json` | Consultar y almacenar las publicaciones compartidas. |
| Entorno seguro | Registro condicionado por `window.isSecureContext` | Asegurar que el Service Worker solo se use con HTTPS o en `localhost`. |
| Web App Manifest | No se encontró un archivo de manifiesto ni una referencia `<link rel="manifest">` | Pendiente para habilitar la instalación como PWA completa. |

## 3. Reporte de configuración del entorno de desarrollo

### 3.1 Herramientas utilizadas

| Herramienta | Versión/configuración observada | Uso en el proyecto |
| --- | --- | --- |
| Sistema operativo | Windows (entorno de trabajo) | Ejecución local del proyecto y de las herramientas de línea de comandos. |
| Node.js | `v26.3.0` | Ejecutar npm y el servidor local. |
| npm | `11.16.0` | Gestionar la dependencia y los scripts del proyecto. |
| http-server | `14.1.1` como dependencia de desarrollo | Servir el contenido estático del directorio `public`. |
| HTML5 | Archivos `.html` | Estructura de la interfaz y metadatos de visualización. |
| CSS | Archivos en `public/src/css/` | Estilos propios de la aplicación. |
| JavaScript | Archivos en `public/src/js/` y `public/sw.js` | Lógica de la aplicación, persistencia local y Service Worker. |
| Material Design Lite | `1.3.0`, cargado desde CDN | Componentes visuales e iconos de la interfaz. |
| Firebase Realtime Database | Endpoint REST configurado en `sw.js` | Persistencia remota de publicaciones. |
| Cache Storage e IndexedDB | APIs web del navegador | Caché de recursos y almacenamiento local de publicaciones. |

### 3.2 Parámetros de configuración

| Parámetro | Valor | Propósito |
| --- | --- | --- |
| Nombre del paquete | `proyectooo` | Identificador definido en `package.json`. |
| Versión del proyecto | `1.0.0` | Versión actual declarada en `package.json`. |
| Tipo de módulos | `commonjs` | Configuración de módulos de Node.js en `package.json`. |
| Directorio público | `public` | Raíz de los archivos expuestos por el servidor. |
| Comando de inicio | `npm start` | Ejecuta `http-server public -c-1`. |
| Política de caché del servidor | `-c-1` | Desactiva la caché HTTP del servidor durante el desarrollo. |
| Service Worker | `/sw.js` | Archivo registrado al terminar de cargar la página. |
| Caché estática | `static-v5` | Almacena la interfaz y archivos esenciales de la aplicación. |
| Caché dinámica | `dynamic-v6` | Guarda respuestas obtenidas durante la navegación y datos remotos. |
| Recursos precacheados | HTML, JavaScript, CSS, imagen y `offline.html` | Permiten cargar el shell de la aplicación sin conexión. |
| Recursos externos tolerantes a fallo | Google Fonts y Material Design Lite desde CDN | Mejoran la interfaz sin impedir la instalación del Service Worker si el CDN no responde. |
| Endpoint de publicaciones | `https://mobileconnect-eadec-default-rtdb.firebaseio.com/post.json` | URL REST consumida y almacenada localmente por el Service Worker. |
| Requisito de seguridad | HTTPS o `localhost` | Condición necesaria para registrar Service Workers. |

### 3.3 Ejecución local

1. Abrir una terminal en la raíz del proyecto.
2. Instalar dependencias con `npm install` si no existe el directorio `node_modules`.
3. Ejecutar `npm start`.
4. Abrir la URL local indicada por `http-server` en un navegador moderno.

Para validar el comportamiento PWA, usar `localhost` o HTTPS. El acceso mediante una dirección IP con HTTP no cumple el contexto seguro que requiere el Service Worker.

## 4. Conclusión

La selección del tipo de aplicación debe responder a los requisitos de rendimiento, acceso al hardware, presupuesto, mantenimiento y conectividad. UTEQGram ya cuenta con una base apropiada para una PWA gracias al Service Worker, Cache Storage e IndexedDB. Al agregar un Web App Manifest podría ofrecer instalación desde el navegador; si se necesitara una integración completa con funciones nativas específicas o publicación obligatoria en tiendas, una aplicación nativa o multiplataforma sería una alternativa más adecuada.
