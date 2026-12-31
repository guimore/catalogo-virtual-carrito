let datosGlobales = null;
let carrito = [];
let carritoEventsInitialized = false;

function getStorageKey() {
  const slug = (datosGlobales?.negocio?.nombre || "catalogo")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");
  return `carrito_${slug}_v1`;
}

function cargarCarrito() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    carrito = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(carrito)) carrito = [];
  } catch {
    carrito = [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(carrito));
  } catch {
    // Ignorar si el navegador bloquea storage
  }
  renderCarritoUI();
}

function formatearPrecio(valor) {
  const moneda = datosGlobales?.negocio?.moneda || "$";
  const num = Number(valor) || 0;
  return `${moneda}${num.toLocaleString("es-AR")}`;
}

async function iniciarCatalogo() {
  try {
    const respuesta = await fetch("data/productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar productos.json");

    datosGlobales = await respuesta.json();
    cargarCarrito();
    inicializarEventosCarrito();

    renderizarNegocio(datosGlobales.negocio);
    renderizarCategorias(datosGlobales.productos);
    renderizarProductos(datosGlobales.productos, datosGlobales.negocio);
    renderCarritoUI();
  } catch (error) {
    console.error(error);
    document.getElementById("lista-productos").innerHTML = `
      <div class="col-12 text-center py-5">
        <p class="text-danger fw-bold">Error al cargar el catálogo.</p>
        <p class="text-muted small">Si lo abrís con doble clic (file://), usá Live Server en VS Code o subilo a un hosting estático.</p>
      </div>`;
  }
}

function renderizarNegocio(negocio) {
  document.title = `${negocio.nombre} | Catálogo Digital`;
  document.getElementById("nombre-negocio").textContent = negocio.nombre;
  document.getElementById("eslogan-negocio").textContent = negocio.eslogan;
  document.getElementById("direccion-negocio").textContent = negocio.direccion;
  document.getElementById("horario-negocio").textContent = negocio.horario;

  const linkGeneral = `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(
    "Hola! Vengo del catálogo web y quiero hacer una consulta."
  )}`;
  document.getElementById("btn-wsp-header").href = linkGeneral;
}

function renderizarCategorias(productos) {
  const contenedor = document.getElementById("filtros-categorias");
  const categorias = ["Todos", ...new Set(productos.map((p) => p.categoria))];

  contenedor.innerHTML = categorias
    .map(
      (cat, idx) => `
      <button type="button"
              class="btn btn-outline-primary btn-sm rounded-pill px-3 btn-categoria ${idx === 0 ? "active" : ""}"
              data-categoria="${cat}">
        ${cat}
      </button>`
    )
    .join("");

  contenedor.querySelectorAll(".btn-categoria").forEach((btn) => {
    btn.addEventListener("click", () => {
      contenedor.querySelectorAll(".btn-categoria").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const seleccionada = btn.dataset.categoria;
      const filtrados =
        seleccionada === "Todos"
          ? datosGlobales.productos
          : datosGlobales.productos.filter((p) => p.categoria === seleccionada);

      renderizarProductos(filtrados, datosGlobales.negocio);
    });
  });
}

function renderizarProductos(productos, negocio) {
  const contenedor = document.getElementById("lista-productos");
  const disponibles = productos.filter((p) => p.disponible);

  if (!disponibles.length) {
    contenedor.innerHTML = `<div class="col-12 text-center py-4 text-muted">No hay productos en esta categoría.</div>`;
    return;
  }

  contenedor.innerHTML = disponibles
    .map((producto) => {
      const precioFormateado = formatearPrecio(producto.precio);

      return `
        <div class="col-12 col-sm-6 col-lg-4">
          <div class="card card-producto shadow-sm h-100">
            <img src="${producto.imagen}" alt="${producto.nombre}" loading="lazy">
            <div class="card-body d-flex flex-column">
              <div class="mb-2">
                <span class="badge bg-light text-secondary border">${producto.categoria}</span>
              </div>
              <h5 class="card-title fw-bold mb-1">${producto.nombre}</h5>
              <p class="card-text text-muted small flex-grow-1">${producto.descripcion}</p>
              <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top gap-2">
                <span class="precio-tag">${precioFormateado}</span>
                <button
                  type="button"
                  class="btn btn-wsp btn-sm rounded-pill px-3"
                  data-add-id="${producto.id}"
                >
                  Agregar al pedido
                </button>
              </div>
            </div>
          </div>
        </div>`;
    })
    .join("");
}

function agregarAlCarrito(id) {
  const productos = datosGlobales?.productos || [];
  const prod = productos.find((p) => String(p.id) === String(id) && p.disponible);
  if (!prod) return;

  const existente = carrito.find((item) => String(item.id) === String(id));
  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({
      id: prod.id,
      nombre: prod.nombre,
      precio: Number(prod.precio) || 0,
      cantidad: 1
    });
  }
  guardarCarrito();
}

function cambiarCantidad(id, delta) {
  const idx = carrito.findIndex((item) => String(item.id) === String(id));
  if (idx === -1) return;

  carrito[idx].cantidad += delta;
  if (carrito[idx].cantidad <= 0) {
    carrito.splice(idx, 1);
  }
  guardarCarrito();
}

function renderCarritoUI() {
  const btnAbrir = document.getElementById("btn-abrir-carrito");
  const countEl = document.getElementById("carrito-count");
  const totalEl = document.getElementById("carrito-total");
  const modalTotalEl = document.getElementById("modal-total");
  const itemsEl = document.getElementById("carrito-items");
  if (!btnAbrir || !itemsEl) return;

  const totalQty = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const totalMonto = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  countEl.textContent = totalQty;
  totalEl.textContent = formatearPrecio(totalMonto);
  modalTotalEl.textContent = formatearPrecio(totalMonto);
  btnAbrir.classList.toggle("d-none", totalQty === 0);

  if (!carrito.length) {
    itemsEl.innerHTML = `<p class="text-muted mb-0">Todavía no agregaste productos.</p>`;
    return;
  }

  itemsEl.innerHTML = carrito
    .map(
      (item) => `
      <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
        <div class="me-2">
          <div class="fw-semibold">${item.nombre}</div>
          <small class="text-muted">${formatearPrecio(item.precio)} c/u</small>
        </div>
        <div class="d-flex align-items-center gap-1">
          <button type="button" class="btn btn-outline-secondary btn-sm px-2" data-action="dec" data-id="${item.id}">-</button>
          <span class="px-2">${item.cantidad}</span>
          <button type="button" class="btn btn-outline-secondary btn-sm px-2" data-action="inc" data-id="${item.id}">+</button>
        </div>
      </div>`
    )
    .join("");
}

function construirMensajeWhatsApp() {
  const negocio = datosGlobales?.negocio || {};
  const saludo = negocio.mensajeSaludo || "Hola! Quiero hacer este pedido:";
  const entrega = document.getElementById("entrega-tipo")?.value || "Retiro en local";
  const nombre = document.getElementById("cliente-nombre")?.value.trim() || "";
  const nota = document.getElementById("cliente-nota")?.value.trim() || "";
  const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const lineas = [
    saludo,
    ...carrito.map(
      (i) => `- ${i.cantidad}x ${i.nombre} (${formatearPrecio(i.precio * i.cantidad)})`
    ),
    `Total: ${formatearPrecio(total)}`,
    `Entrega: ${entrega}`
  ];

  if (nombre) lineas.push(`Nombre: ${nombre}`);
  if (nota) lineas.push(`Nota: ${nota}`);

  return encodeURIComponent(lineas.join("\n"));
}

function inicializarEventosCarrito() {
  if (carritoEventsInitialized) return;
  carritoEventsInitialized = true;

  document.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-id]");
    if (addBtn) {
      agregarAlCarrito(addBtn.dataset.addId);
      return;
    }

    const ctrlBtn = e.target.closest("#carrito-items button[data-action]");
    if (ctrlBtn) {
      const delta = ctrlBtn.dataset.action === "inc" ? 1 : -1;
      cambiarCantidad(ctrlBtn.dataset.id, delta);
    }
  });

  document.getElementById("btn-vaciar-carrito")?.addEventListener("click", () => {
    carrito = [];
    guardarCarrito();
  });

  document.getElementById("btn-enviar-whatsapp")?.addEventListener("click", () => {
    if (!carrito.length) return;
    const phone = datosGlobales?.negocio?.whatsapp;
    if (!phone) return;
    const url = `https://wa.me/${phone}?text=${construirMensajeWhatsApp()}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });
}

document.addEventListener("DOMContentLoaded", iniciarCatalogo);