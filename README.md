# Catálogo Virtual con Carrito y Pedido por WhatsApp

Catálogo web estático, liviano y adaptable a celular y PC, pensado para comercios y emprendimientos locales. No requiere base de datos ni hosting pago: los productos se cargan desde un archivo JSON, el carrito se guarda en `localStorage` y el pedido se envía formateado directo por WhatsApp.

## Demo en vivo

[Ver catálogo funcionando](https://guimore.github.io/catalogo-virtual-carrito/)

## Características

- **100% estático y sin costos fijos:** ideal para desplegar en GitHub Pages o cualquier hosting gratuito.
- **Filtro por categorías:** generado automáticamente a partir de los productos cargados.
- **Carrito persistente (`localStorage`):** mantiene los productos agregados aunque se recargue la página.
- **Pedido directo por WhatsApp:** arma el mensaje con cantidades, subtotal por ítem, total, modalidad de entrega (retiro o envío), nombre y aclaraciones.
- **Diseño responsive:** en PC muestra botón flotante abajo a la derecha; en celular se adapta a barra inferior y modal a pantalla cómoda.
- **Fácil de clonar para clientes:** para adaptar el catálogo a otro negocio solo hace falta editar `data/productos.json` y reemplazar las imágenes en `assets/img/`.

## Tecnologías

- HTML5
- CSS3 (variables CSS y diseño mobile-first)
- JavaScript (Vanilla ES6+)
- Bootstrap 5.3

## Estructura del proyecto

```text
catalogo-virtual-carrito/
├── index.html
├── assets/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   └── app.js
│   └── img/
│       ├── platos/
│       ├── bebidas/
│       ├── extras/
│       └── promos/
└── data/
    └── productos.json
