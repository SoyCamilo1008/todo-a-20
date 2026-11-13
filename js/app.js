(function () {
  const C = window.TODOA20, S = window.Store, $ = (s) => document.querySelector(s);
  const MUNICIPIOS = ["Medellín", "Bello", "Itagüí", "Envigado", "Sabaneta", "La Estrella", "Caldas", "Copacabana", "Girardota", "Barbosa"];
  const CART_KEY = "todoa20_carrito";
  let productos = [], lineas = [], lineaActiva = "todo-a-20", categoria = "Todas", busqueda = "", genero = "Todos", soloNuevo = false, tallaF = "";
  let cart = load();

  // ---------- utilidades ----------
  function load() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} }
  function wa(text) { return `https://wa.me/${C.WHATSAPP}?text=${encodeURIComponent(text)}`; }
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1800); }
  // abre WhatsApp; si el navegador bloquea la ventana, muestra un enlace para tocar
  function openWa(url) {
    let w = null; try { w = window.open(url, "_blank", "noopener"); } catch (e) {}
    if (w) return;
    const t = $("#toast"); t.innerHTML = `<a href="${url}" target="_blank" rel="noopener" style="color:var(--yellow);font-weight:800">Toca aquí para abrir WhatsApp →</a>`;
    t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 9000);
  }
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const precioDe = (p) => p.precio || C.PRECIO_BASE;
  const refDe = (p) => String(p.codigo || p.id || "").slice(0, 6).toUpperCase();
  const tallasDe = (p) => String(p.tallas || "").split(/[,/·]+/).map((t) => t.trim()).filter(Boolean);
  function tallaHtml(p, id) {
    const t = tallasDe(p);
    if (t.length > 1) return `<label class="talla"><b>Talla</b><select data-talla="${S.esc(id)}">${t.map((x) => `<option>${S.esc(x)}</option>`).join("")}</select></label>`;
    return `<div class="talla"><b>Talla:</b> ${t.length ? S.esc(t[0]) : "consultar"}</div>`;
  }
  function tallaElegida(id) {
    const sel = document.querySelector(`[data-talla="${CSS.escape(id)}"]`);
    if (sel) return sel.value;
    const t = tallasDe(productos.find((x) => x.id === id) || {});
    return t.length === 1 ? t[0] : "";
  }

  // ---------- textos fijos ----------
  const avisos = ["🛵 DOMICILIO GRATIS EN TODO EL VALLE DE ABURRÁ", "🏷️ TODO A $20.000", "📦 PRECIOS ESPECIALES PARA MAYORISTAS", "🔥 LLEGAN PRENDAS NUEVAS CADA SEMANA"];
  $("#marquee").innerHTML = [...avisos, ...avisos, ...avisos, ...avisos].map((a) => `<span>${a}</span>`).join("");
  document.querySelectorAll(".minMay").forEach((e) => (e.textContent = C.MINIMO_MAYORISTA));
  $("#year").textContent = new Date().getFullYear();
  const saludo = wa("¡Hola Todo a 20! 👋 Quiero información sobre la ropa.");
  $("#waLink").href = saludo; $("#waFloat").href = saludo; $("#waLink").target = "_blank";
  if (C.INSTAGRAM) $("#igLine").innerHTML = `<a href="https://instagram.com/${S.esc(C.INSTAGRAM)}" target="_blank" rel="noopener">Instagram: @${S.esc(C.INSTAGRAM)}</a>`;

  // ---------- tarjetas ----------
  function card(p) {
    const out = p.agotado, distinto = precioDe(p) !== C.PRECIO_BASE;
    return `<article class="card">
      <div class="ph" data-ver="${S.esc(p.id)}">
        <img loading="lazy" src="${S.esc(p.imagen_url)}" alt="${S.esc(p.categoria)}">
        ${out ? '<span class="badge out">AGOTADO</span>' : p.nuevo ? '<span class="badge">NUEVO</span>' : ""}
      </div>
      <div class="info">
        ${tallaHtml(p, p.id)}
        <div class="row">${distinto ? `<span class="pill-price">${S.fmt(precioDe(p))}</span>` : ""}
          <button class="add" data-add="${S.esc(p.id)}" ${out ? "disabled" : ""}>${out ? "Agotado" : "Agregar +"}</button></div>
      </div></article>`;
  }

  function delaLinea() { return productos.filter((p) => (p.linea || "todo-a-20") === lineaActiva); }
  const pasaGenero = (p) => genero === "Todos" || (p.genero || "Unisex") === genero || p.genero === "Unisex";
  const pasaExtra = (p) => (!soloNuevo || p.nuevo) && (!tallaF || tallasDe(p).some((t) => norm(t) === norm(tallaF)));
  function renderFiltros() {
    const base = delaLinea();
    const n = (g) => base.filter((p) => g === "Todos" || p.genero === g || p.genero === "Unisex").length;
    const tallas = [...new Set(base.filter(pasaGenero).flatMap(tallasDe))];
    $("#filtros").innerHTML =
      ["Todos", "Mujer", "Hombre"].map((g) => `<button class="chip big ${g === genero ? "on" : ""}" data-gen="${g}">${g === "Todos" ? "Todo" : g === "Mujer" ? "👩 Mujer" : "👨 Hombre"}<span class="n">${n(g)}</span></button>`).join("") +
      `<button class="chip big ${soloNuevo ? "on" : ""}" data-nuevo="1">🔥 Solo lo nuevo</button>` +
      (tallas.length ? `<select class="chip big" id="tallaSel" aria-label="Filtrar por talla"><option value="">Todas las tallas</option>${tallas.map((t) => `<option ${t === tallaF ? "selected" : ""}>${S.esc(t)}</option>`).join("")}</select>` : "");
    const ts = $("#tallaSel"); if (ts) ts.onchange = () => { tallaF = ts.value; renderChips(); renderGrid(); };
  }

  function renderLineas() {
    const activas = lineas.filter((l) => l.activa);
    if (activas.length <= 1) { $("#lines").innerHTML = ""; return; }
    $("#lines").innerHTML = activas.map((l) => `<button class="chip ${l.slug === lineaActiva ? "on" : ""}" data-linea="${S.esc(l.slug)}">${S.esc(l.nombre)}</button>`).join("");
  }

  function renderChips() {
    const base = delaLinea().filter((p) => pasaGenero(p) && pasaExtra(p));
    const counts = {};
    base.forEach((p) => (counts[p.categoria] = (counts[p.categoria] || 0) + 1));
    const cats = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    if (categoria !== "Todas" && !counts[categoria]) categoria = "Todas";
    $("#chips").innerHTML = ["Todas", ...cats].map((c) =>
      `<button class="chip ${c === categoria ? "on" : ""}" data-cat="${S.esc(c)}">${S.esc(c)}<span class="n">${c === "Todas" ? base.length : counts[c]}</span></button>`).join("");
  }

  function renderGrid() {
    const q = norm(busqueda);
    const list = delaLinea().filter((p) => pasaGenero(p) && pasaExtra(p) && (categoria === "Todas" || p.categoria === categoria) && (!q || norm(p.categoria).includes(q)));
    $("#grid").innerHTML = list.length ? list.map(card).join("") : `<div class="empty">No encontramos prendas con esa búsqueda. Escríbenos por WhatsApp y te ayudamos 💬</div>`;
    $("#catCount").textContent = `${list.length} prenda${list.length === 1 ? "" : "s"} disponibles`;
  }

  function renderRail() {
    const nuevos = productos.filter((p) => p.nuevo && !p.agotado).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 16);
    $("#novedades").hidden = !nuevos.length;
    $("#rail").innerHTML = nuevos.map(card).join("");
  }

  function renderAll() { renderLineas(); renderFiltros(); renderChips(); renderGrid(); renderRail(); }

  // ---------- carrito ----------
  function add(id, tallaForzada) {
    const p = productos.find((x) => x.id === id); if (!p) return;
    const talla = tallaForzada ?? tallaElegida(id);
    const it = cart.find((x) => x.id === id && (x.nota || "") === talla);
    if (it) it.qty++; else cart.push({ id, nombre: `${p.categoria} · Ref ${refDe(p)}`, precio: precioDe(p), img: p.imagen_url, qty: 1, nota: talla });
    save(); renderCart();
    const b = $("#openCart"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    toast(`✓ Agregado al carrito${talla ? ` (talla ${talla})` : ""}`);
  }

  function renderCart() {
    const n = cart.reduce((a, b) => a + b.qty, 0);
    const total = cart.reduce((a, b) => a + b.qty * b.precio, 0);
    $("#cartCount").textContent = n;
    if (!cart.length) {
      $("#cartBody").innerHTML = `<div class="empty" style="margin-top:20px">Tu carrito está vacío.<br>¡Todo vale $20.000, anímate! 🛍️</div>`;
      $("#cartFoot").innerHTML = ""; return;
    }
    $("#cartBody").innerHTML = cart.map((it, i) => `<div class="citem">
        <img src="${S.esc(it.img)}" alt="">
        <div><b>${S.esc(it.nombre)}</b><span style="font-size:13px;color:var(--muted)">${S.fmt(it.precio)}</span>
          <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Menos">−</button><span>${it.qty}</span><button data-q="${i}" data-d="1" aria-label="Más">+</button></div>
          <input data-nota="${i}" value="${S.esc(it.nota)}" placeholder="Talla / color"></div>
        <button class="rm" data-rm="${i}">Quitar</button></div>`).join("");
    const opts = MUNICIPIOS.map((m) => `<option>${m}</option>`).join("") + `<option value="otro">Otro (fuera del Valle de Aburrá)</option>`;
    const may = n >= C.MINIMO_MAYORISTA;
    $("#cartFoot").innerHTML = `
      ${may ? `<div class="note pink">📦 <b>¡Llevas ${n} prendas!</b> Ya aplicas a <b>precio mayorista</b>. Te confirmamos tu precio especial por WhatsApp.</div>`
            : `<div class="note">📦 Desde ${C.MINIMO_MAYORISTA} prendas te damos precio mayorista. Te faltan ${C.MINIMO_MAYORISTA - n}.</div>`}
      <div class="sum"><span>${n} prenda${n === 1 ? "" : "s"}</span><span>${S.fmt(total)}</span></div>
      <div class="sum"><span>Domicilio</span><span class="free" id="envio">GRATIS</span></div>
      <div class="sum total"><span>Total${may ? " (detal)" : ""}</span><span>${S.fmt(total)}</span></div>
      <div class="two"><div class="field"><label for="cNom">Tu nombre</label><input id="cNom" autocomplete="name" value="${S.esc(localStorage.getItem("todoa20_nom") || "")}"></div>
      <div class="field"><label for="cMun">Municipio</label><select id="cMun">${opts}</select></div></div>
      <div class="field"><label for="cDir">Barrio / dirección (opcional)</label><input id="cDir" autocomplete="street-address"></div>
      <button class="btn green" id="checkout" style="justify-content:center">Pedir por WhatsApp</button>`;
    $("#cMun").onchange = () => { $("#envio").textContent = $("#cMun").value === "otro" ? "A convenir" : "GRATIS"; $("#envio").className = $("#cMun").value === "otro" ? "" : "free"; };
  }

  function checkout() {
    const nom = $("#cNom").value.trim(), mun = $("#cMun").value, dir = $("#cDir").value.trim();
    if (nom) localStorage.setItem("todoa20_nom", nom);
    const n = cart.reduce((a, b) => a + b.qty, 0), total = cart.reduce((a, b) => a + b.qty * b.precio, 0);
    const lines = cart.map((it) => `• ${it.qty} x ${it.nombre}${it.nota ? ` — talla ${it.nota}` : ""} — ${S.fmt(it.qty * it.precio)}`);
    const msg = [
      `¡Hola Todo a 20! 🛍️ Quiero hacer este pedido:`, "", ...lines, "",
      `Total: ${n} prenda${n === 1 ? "" : "s"} — ${S.fmt(total)}`,
      mun === "otro" ? "Envío: fuera del Valle de Aburrá (a convenir)" : `Domicilio GRATIS en ${mun}`,
      n >= C.MINIMO_MAYORISTA ? `📦 Son ${n} prendas, ¿me das precio mayorista?` : null,
      nom ? `Nombre: ${nom}` : null, dir ? `Dirección: ${dir}` : null,
    ].filter((x) => x !== null).join("\n");
    openWa(wa(msg));
  }

  function openCart(on) { $("#drawer").classList.toggle("on", on); $("#overlay").classList.toggle("on", on); }

  // ---------- detalle ----------
  function ver(id) {
    const p = productos.find((x) => x.id === id); if (!p) return;
    $("#modalBox").innerHTML = `<button class="x" data-close aria-label="Cerrar">✕</button>
      <img src="${S.esc(p.imagen_url)}" alt="${S.esc(p.categoria)}">
      <div class="d">
        <div style="font-family:var(--display);font-size:34px">${S.fmt(precioDe(p))}</div>
        ${tallaHtml(p, "m-" + p.id)}
        <div class="note">🛵 Domicilio gratis en el Valle de Aburrá</div>
        <button class="btn" data-add="${S.esc(p.id)}" data-scope="m" ${p.agotado ? "disabled" : ""} style="justify-content:center">${p.agotado ? "Agotado" : "Agregar al carrito"}</button>
        <a class="btn ghost" style="justify-content:center" target="_blank" rel="noopener" href="${wa(`¡Hola! Me interesa la prenda Ref ${refDe(p)} (${p.categoria}). ¿Qué tallas tienen disponibles?`)}">Preguntar por WhatsApp</a>
      </div>`;
    $("#modal").classList.add("on");
  }

  // ---------- eventos ----------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-add],[data-ver],[data-cat],[data-gen],[data-nuevo],[data-linea],[data-q],[data-rm],[data-rail],[data-close],#checkout");
    if (!t) { if (e.target.id === "modal") $("#modal").classList.remove("on"); return; }
    if (t.dataset.add) {
      if (t.dataset.scope === "m") { const sel = $("#modalBox [data-talla]"); add(t.dataset.add, sel ? sel.value : undefined); $("#modal").classList.remove("on"); }
      else add(t.dataset.add);
    }
    else if (t.dataset.ver) ver(t.dataset.ver);
    else if (t.dataset.cat) { categoria = t.dataset.cat; renderChips(); renderGrid(); }
    else if (t.dataset.gen) { genero = t.dataset.gen; renderFiltros(); renderChips(); renderGrid(); }
    else if (t.dataset.nuevo) { soloNuevo = !soloNuevo; renderFiltros(); renderChips(); renderGrid(); }
    else if (t.dataset.linea) { lineaActiva = t.dataset.linea; categoria = "Todas"; renderAll(); }
    else if (t.dataset.q) { const it = cart[+t.dataset.q]; it.qty = Math.max(1, it.qty + +t.dataset.d); save(); renderCart(); }
    else if (t.dataset.rm) { cart.splice(+t.dataset.rm, 1); save(); renderCart(); }
    else if (t.dataset.rail) { const r = $("#rail"); r.scrollBy({ left: r.clientWidth * 0.8 * +t.dataset.rail, behavior: "smooth" }); }
    else if (t.dataset.close !== undefined) $("#modal").classList.remove("on");
    else if (t.id === "checkout") checkout();
  });
  document.addEventListener("input", (e) => { if (e.target.dataset.nota !== undefined) { cart[+e.target.dataset.nota].nota = e.target.value; save(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.remove("on"); openCart(false); } });
  $("#openCart").onclick = () => openCart(true);
  $("#closeCart").onclick = () => openCart(false);
  $("#overlay").onclick = () => openCart(false);
  let qt; $("#q").addEventListener("input", (e) => { clearTimeout(qt); qt = setTimeout(() => { busqueda = e.target.value; renderGrid(); }, 150); });

  $("#leadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const lead = { nombre: $("#lNombre").value.trim(), telefono: $("#lTel").value.trim(), ciudad: $("#lCiudad").value.trim(),
      tipo_negocio: $("#lTipo").value, cantidad: $("#lCant").value, mensaje: $("#lMsg").value.trim() };
    const msg = `¡Hola Todo a 20! 📦 Quiero comprar AL POR MAYOR.\n\nNombre: ${lead.nombre}\nCiudad: ${lead.ciudad}\nWhatsApp: ${lead.telefono}\nCómo vendo: ${lead.tipo_negocio}\nCantidad aprox.: ${lead.cantidad}${lead.mensaje ? `\nMe interesa: ${lead.mensaje}` : ""}\n\n¿Me envían la lista de precios mayoristas?`;
    openWa(wa(msg));
    try { await S.registrarMayorista(lead); } catch (err) { console.warn("No se guardó el contacto", err); }
    $("#leadOk").hidden = false; e.target.reset();
  });

  // ---------- inicio ----------
  renderCart();
  (async () => {
    try {
      [productos, lineas] = await Promise.all([S.productos(), S.lineas().catch(() => [])]);
      const activa = lineas.find((l) => l.activa); if (activa) lineaActiva = activa.slug;
      // refresca precios del carrito con los actuales
      cart = cart.filter((it) => productos.some((p) => p.id === it.id));
      cart.forEach((it) => { const p = productos.find((x) => x.id === it.id); it.precio = precioDe(p); });
      save(); renderAll(); renderCart();
    } catch (err) {
      console.error(err);
      $("#grid").innerHTML = `<div class="empty">No pudimos cargar el catálogo. Escríbenos por WhatsApp 💬</div>`;
    }
  })();
})();
