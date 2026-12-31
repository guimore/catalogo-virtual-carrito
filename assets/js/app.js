let datosGlobales = null;
let carrito = [];
let carritoEventsInitialized = false;
let filtrosEventsInitialized = false;
let categoriaActual = "Todos";
let textoBusqueda = "";

function escaparHTML(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizarTelefonoWA(raw) {
  const digits = String(raw || "").replace(/\D+/g, "");
  return digits.length >= 8 ? digits : "";
}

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
    inicializarEventosFiltros();

    renderizarNegocio(datosGlobales.negocio);
    renderizarCategorias(datosGlobales.productos || []);
    aplicarFiltrosYRenderizar();
    renderCarritoUI();
  } catch (error) {
    console.error(error);
    const contenedor = document.getElementById("lista-productos");
    if (contenedor) {
      contenedor.innerHTML = `
        <div class="col-12 text-center py-5">
          <p class="text-danger fw-bold">Error al cargar el catálogo.</p>
          <p class="text-muted small">Si lo abrís con doble clic (file://), usá Live Server en VS Code o subilo a un hosting estático.</p>
        </div>`;
    }
  }
}

function renderizarNegocio(negocio = {}) {
  const nombre = negocio.nombre || "Catálogo Digital";
  document.title = `${nombre} | Catálogo Digital`;

  const elNombre = document.getElementById("nombre-negocio");
  const elEslogan = document.getElementById("eslogan-negocio");
  const elDireccion = document.getElementById("direccion-negocio");
  const elHorario = document.getElementById("horario-negocio");
  const btnWsp = document.getElementById("btn-wsp-header");

  if (elNombre) elNombre.textContent = nombre;
  if (elEslogan) elEslogan.textContent = negocio.eslogan || "";
  if (elDireccion) elDireccion.textContent = negocio.direccion || "-";
  if (elHorario) elHorario.textContent = negocio.horario || "-";

  if (btnWsp && negocio.whatsapp) {
    btnWsp.href = `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(
      "Hola! Vengo del catálogo web y quiero hacer una consulta."
    )}`;
  }
}

function inicializarEventosFiltros() {
  if (filtrosEventsInitialized) return;
  filtrosEventsInitialized = true;

  const inputBuscador = document.getElementById("buscador");
  if (inputBuscador) {
    inputBuscador.addEventListener("input", (e) => {
      textoBusqueda = e.target.value.trim().toLowerCase();
      aplicarFiltrosYRenderizar();
    });
  }
}

function renderizarCategorias(productos) {
  const contenedor = document.getElementById("filtros-categorias");
  if (!contenedor) return;

  const categorias = ["Todos", ...new Set(productos.map((p) => p.categoria).filter(Boolean))];
  if (!categorias.includes(categoriaActual)) {
    categoriaActual = "Todos";
  }

  contenedor.innerHTML = categorias
    .map(
      (cat) => `
      <button type="button"
              class="btn btn-outline-primary btn-sm rounded-pill px-3 btn-categoria ${cat === categoriaActual ? "active" : ""}"
              data-categoria="${escaparHTML(cat)}">
        ${escaparHTML(cat)}
      </button>`
    )
    .join("");

  contenedor.querySelectorAll(".btn-categoria").forEach((btn) => {
    btn.addEventListener("click", () => {
      contenedor.querySelectorAll(".btn-categoria").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      categoriaActual = btn.dataset.categoria || "Todos";
      aplicarFiltrosYRenderizar();
    });
  });
}

function aplicarFiltrosYRenderizar() {
  const productos = datosGlobales?.productos || [];
  const filtrados = productos.filter((p) => {
    const coincideCategoria =
      categoriaActual === "Todos" || p.categoria === categoriaActual;

    const texto = `${p.nombre || ""} ${p.descripcion || ""} ${p.categoria || ""}`.toLowerCase();
    const coincideTexto = !textoBusqueda || texto.includes(textoBusqueda);

    return coincideCategoria && coincideTexto;
  });

  renderizarProductos(filtrados);
}

function renderizarProductos(productos) {
  const contenedor = document.getElementById("lista-productos");
  if (!contenedor) return;

  if (!productos.length) {
    const msg = textoBusqueda
      ? `No encontramos productos para "${escaparHTML(textoBusqueda)}".`
      : "No hay productos en esta categoría.";
    contenedor.innerHTML = `<div class="col-12 text-center py-4 text-muted">${msg}</div>`;
    return;
  }

  contenedor.innerHTML = productos
    .map((producto) => {
      const sinStock = producto.disponible === false;
      const precioFormateado = formatearPrecio(producto.precio);

      let badgeEstado = "";
      if (sinStock) {
        badgeEstado = `<span class="badge bg-secondary badge-etiqueta">Sin stock</span>`;
      } else if (producto.promo) {
        badgeEstado = `<span class="badge bg-danger badge-etiqueta">Oferta</span>`;
      } else if (producto.destacado) {
        badgeEstado = `<span class="badge bg-warning text-dark badge-etiqueta">Más pedido</span>`;
      }

      return `
        <div class="col-12 col-sm-6 col-lg-4">
          <div class="card card-producto shadow-sm h-100 ${sinStock ? "card-sin-stock" : ""}">
            <div class="card-img-wrapper">
              ${badgeEstado}
              <img src="${escaparHTML(producto.imagen)}" alt="${escaparHTML(producto.nombre)}" loading="lazy">
            </div>
            <div class="card-body d-flex flex-column">
              <div class="mb-2">
                <span class="badge bg-light text-secondary border">${escaparHTML(producto.categoria)}</span>
              </div>
              <h5 class="card-title fw-bold mb-1">${escaparHTML(producto.nombre)}</h5>
              <p class="card-text text-muted small flex-grow-1">${escaparHTML(producto.descripcion || "")}</p>
              <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top gap-2">
                <span class="precio-tag">${precioFormateado}</span>
                <button
                  type="button"
                  class="btn ${sinStock ? "btn-secondary" : "btn-wsp"} btn-sm rounded-pill px-3"
                  ${sinStock ? "disabled" : `data-add-id="${escaparHTML(producto.id)}"`}
                >
                  ${sinStock ? "Sin stock" : "Agregar al pedido"}
                </button>
              </div>
            </div>
          </div>
        </div>`;
    })
    .join("");
}

function mostrarFeedbackBoton(btn) {
  if (!btn || btn.dataset.feedbackActive === "1") return;
  btn.dataset.feedbackActive = "1";

  const textoOriginal = btn.textContent;
  btn.textContent = "Agregado ✓";
  btn.classList.remove("btn-wsp");
  btn.classList.add("btn-success");

  setTimeout(() => {
    btn.textContent = textoOriginal;
    btn.classList.remove("btn-success");
    btn.classList.add("btn-wsp");
    delete btn.dataset.feedbackActive;
  }, 900);
}

function agregarAlCarrito(id) {
  const productos = datosGlobales?.productos || [];
  const prod = productos.find((p) => String(p.id) === String(id) && p.disponible !== false);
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

  if (countEl) countEl.textContent = totalQty;
  if (totalEl) totalEl.textContent = formatearPrecio(totalMonto);
  if (modalTotalEl) modalTotalEl.textContent = formatearPrecio(totalMonto);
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
          <div class="fw-semibold">${escaparHTML(item.nombre)}</div>
          <small class="text-muted">${formatearPrecio(item.precio)} c/u</small>
        </div>
        <div class="d-flex align-items-center gap-1">
          <button type="button" class="btn btn-outline-secondary btn-sm px-2" data-action="dec" data-id="${escaparHTML(item.id)}">-</button>
          <span class="px-2">${item.cantidad}</span>
          <button type="button" class="btn btn-outline-secondary btn-sm px-2" data-action="inc" data-id="${escaparHTML(item.id)}">+</button>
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
  const telCliente = normalizarTelefonoWA(document.getElementById("cliente-whatsapp")?.value);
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
  if (telCliente) lineas.push(`WhatsApp cliente: ${telCliente}`);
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
      mostrarFeedbackBoton(addBtn);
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

  document.getElementById("btn-enviar-cliente-whatsapp")?.addEventListener("click", () => {
    if (!carrito.length) return;
    const rawPhone = document.getElementById("cliente-whatsapp")?.value;    const phoneCliente = normalizarTelefonoWA(rawPhone);
    if (!phoneCliente) {
      alert("Ingresá tu número de WhatsApp con código de país (ej. 54911...).");
      document.getElementById("cliente-whatsapp")?.focus();
      return;
    }

    const textoBase = decodeURIComponent(construirMensajeWhatsApp());
    const copia = `Copia de tu pedido:\n\n${textoBase}`;
    const url = `https://wa.me/${phoneCliente}?text=${encodeURIComponent(copia)}`;
    window.open(url, "_blank", "noopener,noreferrer");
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
