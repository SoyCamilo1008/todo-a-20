// ============ BaraTodos · tienda ============
(function () {
  const C = window.TODOA20, S = window.Store;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = S.esc, fmt = S.fmt;
  const WA = C.WHATSAPP;
  const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  let productos = [], cupones = [], escala = [];
  let cart = LS.get("bt_cart", []);              // [{id, talla, qty}]
  let cupon = LS.get("bt_cupon", null);          // {codigo, porcentaje}
  const st = { gen: "Todos", cat: "Todas", q: "", limite: 24 };

  // ---------- utilidades ----------
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2300); }
  const ref = (p) => String(p.codigo || p.id).slice(0, 6).toUpperCase();
  const flat = (url) => (/\.(webp|png)(\?|$)/i.test(url || "") ? "" : "flat");
  const tallasDe = (p) => String(p.tallas || "").split(/[,/;]+/).map((s) => s.trim()).filter(Boolean);
  const waUrl = (txt) => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
  const precio = (p) => Number(p.precio || C.PRECIO_BASE);

  $("#year").textContent = new Date().getFullYear();
  $("#waLink").href = waUrl("Hola BaraTodos 👋");
  $("#waFloat").href = waUrl("Hola BaraTodos 👋 Quiero información.");
  $$(".minMay").forEach((e) => (e.textContent = C.MINIMO_MAYORISTA));
  if (C.INSTAGRAM) $("#igLine").innerHTML = `<a href="https://instagram.com/${esc(C.INSTAGRAM)}" target="_blank" rel="noopener">@${esc(C.INSTAGRAM)}</a>`;

  // ---------- intro ----------
  const introSeen = sessionStorage.getItem("bt_intro");
  setTimeout(() => { document.body.classList.add("intro-done"); document.body.classList.remove("intro-on"); sessionStorage.setItem("bt_intro", 1); revealHero(); }, introSeen ? 250 : 1700);
  $("#intro").addEventListener("click", () => { document.body.classList.add("intro-done"); document.body.classList.remove("intro-on"); revealHero(); });
  function revealHero() { $$(".hero .reveal").forEach((e) => e.classList.add("in")); }

  // ---------- header / scroll ----------
  const header = $("#site");
  const onScroll = () => header.classList.toggle("solid", scrollY > 30);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  const observe = () => $$(".reveal:not(.in)").forEach((e) => { if (!e.closest(".hero")) io.observe(e); });

  // parallax del escenario del hero
  const stage = $("#stage");
  if (matchMedia("(hover:hover)").matches) {
    addEventListener("mousemove", (e) => {
      if (scrollY > innerHeight) return;
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      $(".f1", stage).style.transform = `translate(${x * -18}px,${y * -14}px)`;
      $(".f2", stage).style.transform = `translate(${x * 30}px,${y * 22}px) rotate(-6deg)`;
      $(".f3", stage).style.transform = `translate(${x * 24}px,${y * -20}px) rotate(7deg)`;
    }, { passive: true });
  } else { $(".f2", stage).style.transform = "rotate(-6deg)"; $(".f3", stage).style.transform = "rotate(7deg)"; }

  // marquee
  const avisos = ["Todo a $20.000", "Domicilio gratis en el Valle de Aburrá", `Precio mayorista desde ${C.MINIMO_MAYORISTA} prendas`, "20% OFF con tu cupón", "Mujer · Hombre · Unisex", "Llega ropa nueva cada semana"];
  $("#marquee").innerHTML = [...avisos, ...avisos].map((a) => `<span>${esc(a)}</span>`).join("");

  // ---------- tarjetas ----------
  function card(p) {
    const tag = p.agotado ? `<span class="tag out">Agotado</span>` : p.nuevo ? `<span class="tag new">Nuevo</span>` : "";
    return `<article class="card ${p.agotado ? "sold" : ""}" tabindex="0" data-id="${esc(p.id)}" aria-label="${esc(p.nombre || p.categoria)}">
      <div class="ph">${tag}<img class="${flat(p.imagen_url)}" src="${esc(p.imagen_url)}" alt="${esc(p.nombre || p.categoria)}" loading="lazy" decoding="async">
        ${p.agotado ? "" : `<button class="add" data-add="${esc(p.id)}" aria-label="Agregar al carrito">+</button>`}</div>
      <div class="info"><div><h3>${esc(p.nombre || p.categoria)}</h3><small>${esc(p.categoria)} · ${esc(p.genero)}</small></div><span class="price">${fmt(precio(p))}</span></div>
    </article>`;
  }

  function pintarGeneros() {
    const pick = (g) => productos.find((p) => p.genero === g && /webp/.test(p.imagen_url) && !p.agotado) || productos.find((p) => p.genero === g);
    const n = (g) => productos.filter((p) => p.genero === g || (g !== "Unisex" && p.genero === "Unisex")).length;
    const prefer = { Mujer: ["p31", "p47", "p35"], Hombre: ["p58", "p39", "p16"], Unisex: ["p09", "p05", "p90"] };
    const imgFor = (g) => (prefer[g].map((c) => productos.find((p) => p.codigo === c && !p.agotado)).find(Boolean) || pick(g) || {}).imagen_url || "";
    $("#genders").innerHTML = ["Mujer", "Hombre", "Unisex"].map((g) => `
      <button class="gcard reveal" data-gen="${g}"><img src="${esc(imgFor(g))}" alt="" loading="lazy">
        <div class="gtxt"><div><h3>${g}</h3><small>${n(g)} prendas · todo a $20.000</small></div><span class="arrow">→</span></div></button>`).join("");
  }
  $("#genders").addEventListener("click", (e) => { const b = e.target.closest("[data-gen]"); if (!b) return; st.gen = b.dataset.gen; st.cat = "Todas"; pintarFiltros(); pintarGrid(); $("#catalogo").scrollIntoView({ behavior: "smooth" }); });

  function pintarHero() {
    const pref = ["p31", "p58", "p09", "p40", "p05", "p90", "p47"];
    const list = pref.map((c) => productos.find((p) => p.codigo === c)).filter(Boolean);
    const pool = list.length >= 3 ? list : productos.filter((p) => /webp/.test(p.imagen_url));
    ["#h1", "#h2", "#h3"].forEach((id, i) => { const p = pool[i]; if (!p) return; const im = $(id); im.onload = () => im.classList.add("ok"); im.src = p.imagen_url; });
    // rotación suave de la prenda central
    let k = 0; const extra = pool.slice(3);
    if (extra.length) setInterval(() => {
      if (document.hidden || scrollY > innerHeight) return;
      const im = $("#h1"); im.classList.remove("ok");
      setTimeout(() => { const p = [pool[0], ...extra][(++k) % (extra.length + 1)]; im.src = p.imagen_url; }, 450);
    }, 4200);
  }

  function pintarRail() {
    const nuevos = productos.filter((p) => p.nuevo && !p.agotado);
    const list = (nuevos.length ? nuevos : productos).slice(0, 16);
    $("#rail").innerHTML = list.map(card).join("");
  }
  $$("[data-rail]").forEach((b) => (b.onclick = () => { const r = $("#rail"); r.scrollBy({ left: +b.dataset.rail * r.clientWidth * 0.8, behavior: "smooth" }); }));

  // ---------- filtros ----------
  const enGenero = (p) => st.gen === "Todos" || p.genero === st.gen || (st.gen !== "Unisex" && p.genero === "Unisex");
  function pintarFiltros() {
    $("#genSeg").innerHTML = ["Todos", "Mujer", "Hombre", "Unisex"].map((g) => `<button class="${st.gen === g ? "on" : ""}" data-g="${g}">${g}</button>`).join("");
    const base = productos.filter(enGenero), cats = {};
    base.forEach((p) => (cats[p.categoria] = (cats[p.categoria] || 0) + 1));
    if (st.cat !== "Todas" && !cats[st.cat]) st.cat = "Todas";
    $("#chips").innerHTML = [["Todas", base.length], ...Object.entries(cats).sort((a, b) => b[1] - a[1])]
      .map(([c, n]) => `<button class="chip ${st.cat === c ? "on" : ""}" data-c="${esc(c)}">${esc(c)}<b>${n}</b></button>`).join("");
  }
  $("#genSeg").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (!b) return; st.gen = b.dataset.g; st.limite = 24; pintarFiltros(); pintarGrid(); });
  $("#chips").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (!b) return; st.cat = b.dataset.c; st.limite = 24; pintarFiltros(); pintarGrid(); });
  $("#more").addEventListener("click", (e) => { if (e.target.closest("#verMas")) { st.limite += 24; pintarGrid(); } });
  let qt; $("#q").addEventListener("input", (e) => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value.trim().toLowerCase(); st.limite = 24; pintarGrid(); }, 120); });

  function pintarGrid() {
    const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const q = norm(st.q);
    const list = productos.filter((p) => enGenero(p) && (st.cat === "Todas" || p.categoria === st.cat) &&
      (!q || norm(`${p.nombre} ${p.categoria} ${p.genero} ${p.descripcion || ""} ${ref(p)}`).includes(q)));
    $("#grid").innerHTML = list.slice(0, st.limite).map(card).join("") || `<div class="empty">No encontramos prendas con ese filtro. Escríbenos por WhatsApp y te ayudamos.</div>`;
    const resto = list.length - st.limite;
    $("#more").innerHTML = resto > 0 ? `<button class="btn ghost" id="verMas">Ver más prendas (${resto})</button>` : "";
    $("#catCount").textContent = `${list.length} ${list.length === 1 ? "prenda" : "prendas"} · todas a ${fmt(C.PRECIO_BASE)}`;
  }

  // ---------- detalle ----------
  let sel = null;
  function abrirDetalle(id) {
    const p = productos.find((x) => String(x.id) === String(id)); if (!p) return;
    const tallas = tallasDe(p); sel = { id: p.id, talla: tallas.length === 1 ? tallas[0] : "", qty: 1 };
    $("#modalBox").innerHTML = `
      <button class="x" data-close aria-label="Cerrar">✕</button>
      <div class="pd-ph" id="pdph"><img class="${flat(p.imagen_url)}" src="${esc(p.imagen_url)}" alt="${esc(p.nombre)}"></div>
      <div class="pd-info">
        <span class="eyebrow">${esc(p.categoria)} · ${esc(p.genero)} · Ref ${esc(ref(p))}</span>
        <h3>${esc(p.nombre || p.categoria)}</h3>
        <div class="pp">${fmt(precio(p))}<small>precio único BaraTodos</small></div>
        ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ""}
        <div><div class="pd-label">Talla</div>
          ${tallas.length ? `<div class="sizes" id="sizes" style="margin-top:10px">${tallas.map((t) => `<button class="${sel.talla === t ? "on" : ""}" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>`
            : `<p style="margin-top:6px">Te confirmamos las tallas disponibles por WhatsApp.</p>`}</div>
        <div><div class="pd-label">Cantidad</div><div class="qty" style="margin-top:10px"><button data-q="-1" aria-label="Menos">−</button><span id="pdq">1</span><button data-q="1" aria-label="Más">+</button></div></div>
        <div class="pd-actions">
          ${p.agotado ? `<button class="btn full" disabled>Agotado</button>` : `<button class="btn lime full" id="pdAdd">Agregar al carrito · <span id="pdTot">${fmt(precio(p))}</span></button>`}
          <a class="btn wa full" target="_blank" rel="noopener" href="${waUrl(`Hola BaraTodos 👋 Me interesa esta prenda:\n${p.nombre || p.categoria} · Ref ${ref(p)} · ${fmt(precio(p))}\n¿Qué tallas tienen?`)}">Preguntar por WhatsApp</a>
        </div>
        <div class="pd-meta"><span>Domicilio gratis Valle de Aburrá</span><span>Mayorista desde ${C.MINIMO_MAYORISTA}</span></div>
      </div>`;
    abrir("#modal");
  }
  $("#modalBox").addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("#pdph")) return t.closest("#pdph").classList.toggle("zoom");
    const sz = t.closest("[data-t]"); if (sz) { sel.talla = sz.dataset.t; $$("#sizes button").forEach((b) => b.classList.toggle("on", b === sz)); return; }
    const q = t.closest("[data-q]"); if (q) { sel.qty = Math.max(1, Math.min(99, sel.qty + +q.dataset.q)); $("#pdq").textContent = sel.qty; const p = productos.find((x) => x.id === sel.id); $("#pdTot") && ($("#pdTot").textContent = fmt(precio(p) * sel.qty)); return; }
    if (t.closest("#pdAdd")) {
      const p = productos.find((x) => x.id === sel.id);
      if (tallasDe(p).length > 1 && !sel.talla) { toast("Elige una talla 👆"); $("#sizes").animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 300 }); return; }
      agregar(sel.id, sel.talla, sel.qty); cerrar("#modal"); return;
    }
  });

  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (add) { e.stopPropagation(); const p = productos.find((x) => String(x.id) === add.dataset.add); if (tallasDe(p).length > 1) return abrirDetalle(p.id); return agregar(p.id, tallasDe(p)[0] || "", 1); }
    const c = e.target.closest(".card"); if (c) return abrirDetalle(c.dataset.id);
    if (e.target.closest("[data-open-coupon]")) return abrirCupon();
    if (e.target.closest("[data-close]")) { const m = e.target.closest(".modal"); if (m) cerrar("#" + m.id); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { cerrar("#modal"); cerrar("#cmodal"); cerrarCarrito(); }
    if (e.key === "Enter" && e.target.classList?.contains("card")) abrirDetalle(e.target.dataset.id);
  });
  $$(".modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) cerrar("#" + m.id); }));
  function abrir(sel) { $(sel).classList.add("on"); document.body.style.overflow = "hidden"; }
  function cerrar(sel) { $(sel).classList.remove("on"); if (!$$(".modal.on").length && !$("#drawer").classList.contains("on")) document.body.style.overflow = ""; }

  // ---------- carrito ----------
  const guardarCart = () => { LS.set("bt_cart", cart); LS.set("bt_cupon", cupon); };
  const unidades = () => cart.reduce((a, i) => a + i.qty, 0);
  function agregar(id, talla, qty) {
    const it = cart.find((i) => i.id === id && i.talla === talla);
    if (it) it.qty = Math.min(99, it.qty + qty); else cart.push({ id, talla, qty });
    guardarCart(); pintarCarrito();
    const b = $("#openCart"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    toast("Agregado al carrito ✓");
  }
  // escala mayorista: el precio por prenda baja según cuántas prendas lleve en total
  const nivel = (n) => escala.filter((t) => n >= t.desde).pop() || null;
  const siguiente = (n) => escala.find((t) => n < t.desde) || null;
  function totales() {
    const items = cart.map((i) => ({ ...i, p: productos.find((x) => x.id === i.id) })).filter((i) => i.p);
    const n = items.reduce((a, i) => a + i.qty, 0), niv = nivel(n);
    const unit = (p) => (niv ? Math.min(niv.precio, precio(p)) : precio(p));
    const bruto = items.reduce((a, i) => a + precio(i.p) * i.qty, 0);
    const sub = items.reduce((a, i) => a + unit(i.p) * i.qty, 0);
    const desc = cupon && !niv ? Math.round((sub * cupon.porcentaje) / 100) : 0;
    return { items, bruto, sub, ahorroMay: bruto - sub, niv, unit, desc, total: sub - desc, n };
  }
  function pintarCarrito() {
    const t = totales();
    $("#cartCount").textContent = t.n;
    if (!t.items.length) {
      $("#cartBody").innerHTML = `<div class="cart-empty"><b>Tu carrito está vacío</b>Todo vale ${fmt(C.PRECIO_BASE)}. Elige lo que te guste.<br><br><button class="btn lime" data-go-cat>Ver catálogo</button></div>`;
      $("#cartFoot").innerHTML = cupon ? "" : `<button class="get-cupon" data-open-coupon>🎁 Recibe tu cupón del 20% antes de comprar</button>`;
      return;
    }
    $("#cartBody").innerHTML = t.items.map((i, k) => {
      const tallas = tallasDe(i.p);
      return `<div class="citem" data-k="${k}">
        <div class="th"><img src="${esc(i.p.imagen_url)}" alt="" class="${flat(i.p.imagen_url)}" style="${flat(i.p.imagen_url) ? "mix-blend-mode:multiply" : ""}"></div>
        <div><b>${esc(i.p.nombre || i.p.categoria)}</b><small>Ref ${esc(ref(i.p))}</small><br>
          ${tallas.length > 1 ? `<select data-talla aria-label="Talla"><option value="">Talla…</option>${tallas.map((x) => `<option ${x === i.talla ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>` : `<small>Talla: ${esc(i.talla || "a confirmar")}</small>`}
          <br><div class="qty"><button data-dq="-1" aria-label="Menos">−</button><span>${i.qty}</span><button data-dq="1" aria-label="Más">+</button></div></div>
        <div style="text-align:right">${t.niv ? `<small style="text-decoration:line-through">${fmt(precio(i.p) * i.qty)}</small>` : ""}<div class="pr">${fmt(t.unit(i.p) * i.qty)}</div><button class="rm" data-rm>Quitar</button></div>
      </div>`;
    }).join("");
    const sig = siguiente(t.n);
    const notaMay = t.niv
      ? `<div class="note may">📦 Precio mayorista: ${fmt(t.niv.precio)} por prenda${sig ? `. Con ${sig.desde - t.n} más bajas a ${fmt(sig.precio)}` : ""}.</div>`
      : sig ? `<div class="note">📦 Te faltan ${sig.desde - t.n} prendas para precio mayorista: ${fmt(sig.precio)} por prenda.</div>` : "";
    $("#cartFoot").innerHTML = `
      ${t.niv && cupon ? `<div class="note">Tu cupón ${esc(cupon.codigo)} aplica en compras al detal. Con precio mayorista ya tienes el mejor precio.</div>` : ""}
      ${t.niv ? "" : cupon ? `<div class="cupon-ok"><span>🎟️ Cupón ${esc(cupon.codigo)} · ${cupon.porcentaje}% OFF</span><button data-quitar-cupon>Quitar</button></div>`
        : `<form class="cupon-row" id="cuponForm"><input id="cuponIn" placeholder="¿Tienes cupón?" aria-label="Código de cupón" maxlength="20"><button>Aplicar</button></form>
           <button class="get-cupon" data-open-coupon>🎁 ¿No tienes? Recibe tu cupón del 20% aquí</button>`}
      ${notaMay}
      <div class="tot">
        <div><span>Subtotal (${t.n} ${t.n === 1 ? "prenda" : "prendas"})</span><span>${fmt(t.bruto)}</span></div>
        ${t.ahorroMay ? `<div class="disc"><span>Precio mayorista (${fmt(t.niv.precio)} c/u)</span><span>−${fmt(t.ahorroMay)}</span></div>` : ""}
        ${t.desc ? `<div class="disc"><span>Descuento ${cupon.porcentaje}%</span><span>−${fmt(t.desc)}</span></div>` : ""}
        <div><span>Domicilio Valle de Aburrá</span><span>Gratis</span></div>
        <div class="big"><span>Total</span><span>${fmt(t.total)}</span></div>
      </div>
      <div class="cdata"><input id="cNombre" placeholder="Tu nombre" autocomplete="name" maxlength="60" value="${esc(LS.get("bt_nombre", ""))}"><input id="cBarrio" placeholder="Barrio / municipio" maxlength="60" value="${esc(LS.get("bt_barrio", ""))}"></div>
      <button class="btn wa full" id="checkout"><svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3z"/></svg> Finalizar pedido por WhatsApp</button>`;
  }
  $("#cartBody").addEventListener("click", (e) => {
    if (e.target.closest("[data-go-cat]")) { cerrarCarrito(); $("#catalogo").scrollIntoView({ behavior: "smooth" }); return; }
    const row = e.target.closest(".citem"); if (!row) return;
    const t = totales(), item = t.items[+row.dataset.k], real = cart.find((i) => i.id === item.id && i.talla === item.talla);
    if (e.target.closest("[data-rm]")) cart = cart.filter((i) => i !== real);
    const dq = e.target.closest("[data-dq]"); if (dq) { real.qty += +dq.dataset.dq; if (real.qty < 1) cart = cart.filter((i) => i !== real); }
    if (e.target.closest("[data-rm]") || dq) { guardarCart(); pintarCarrito(); }
  });
  $("#cartBody").addEventListener("change", (e) => {
    if (!e.target.matches("[data-talla]")) return;
    const row = e.target.closest(".citem"), item = totales().items[+row.dataset.k], real = cart.find((i) => i.id === item.id && i.talla === item.talla);
    const dup = cart.find((i) => i !== real && i.id === real.id && i.talla === e.target.value);
    if (dup) { dup.qty += real.qty; cart = cart.filter((i) => i !== real); } else real.talla = e.target.value;
    guardarCart(); pintarCarrito();
  });
  $("#cartFoot").addEventListener("submit", (e) => {
    if (e.target.id !== "cuponForm") return; e.preventDefault();
    aplicarCupon($("#cuponIn").value);
  });
  $("#cartFoot").addEventListener("click", (e) => {
    if (e.target.closest("[data-quitar-cupon]")) { cupon = null; guardarCart(); pintarCarrito(); return; }
    if (e.target.closest("#checkout")) checkout();
  });
  $("#cartFoot").addEventListener("input", (e) => { if (e.target.id === "cNombre") LS.set("bt_nombre", e.target.value); if (e.target.id === "cBarrio") LS.set("bt_barrio", e.target.value); });

  function aplicarCupon(code) {
    code = String(code || "").trim().toUpperCase(); if (!code) return;
    const c = cupones.find((x) => x.codigo.toUpperCase() === code && x.activo !== false);
    if (!c) { toast("Ese cupón no es válido o ya no está activo"); return false; }
    cupon = { codigo: c.codigo, porcentaje: c.porcentaje }; guardarCart(); pintarCarrito(); toast(`Cupón ${c.codigo} aplicado: ${c.porcentaje}% OFF ✓`); return true;
  }

  function checkout() {
    const t = totales();
    const falta = t.items.find((i) => tallasDe(i.p).length > 1 && !i.talla);
    if (falta) { toast(`Elige la talla de "${falta.p.nombre || falta.p.categoria}"`); return; }
    const nombre = ($("#cNombre")?.value || "").trim(), barrio = ($("#cBarrio")?.value || "").trim();
    const lines = t.items.map((i, k) => `${k + 1}. ${i.p.nombre || i.p.categoria} · Ref ${ref(i.p)}${i.talla ? " · Talla " + i.talla : ""} · x${i.qty} = ${fmt(t.unit(i.p) * i.qty)}`);
    const txt = [
      "Hola BaraTodos 👋 Quiero hacer este pedido:", "", ...lines, "",
      `Prendas: ${t.n}`, `Subtotal: ${fmt(t.bruto)}`,
      ...(t.ahorroMay ? [`Precio mayorista (${fmt(t.niv.precio)} c/u): −${fmt(t.ahorroMay)}`] : []),
      ...(t.desc ? [`Cupón ${cupon.codigo} (−${cupon.porcentaje}%): −${fmt(t.desc)}`] : []),
      `*Total: ${fmt(t.total)}*`,
      ...(t.niv ? ["", `📦 Pedido al por mayor (${t.n} prendas).`] : []),
      "", ...(nombre ? [`Nombre: ${nombre}`] : []), ...(barrio ? [`Barrio / municipio: ${barrio}`] : []),
      "¿Me confirman disponibilidad para coordinar el pago y el domicilio?",
    ].join("\n");
    window.open(waUrl(txt), "_blank", "noopener");
  }

  function abrirCarrito() { pintarCarrito(); $("#drawer").classList.add("on"); $("#drawer").setAttribute("aria-hidden", "false"); $("#overlay").classList.add("on"); document.body.style.overflow = "hidden"; }
  function cerrarCarrito() { $("#drawer").classList.remove("on"); $("#drawer").setAttribute("aria-hidden", "true"); $("#overlay").classList.remove("on"); if (!$$(".modal.on").length) document.body.style.overflow = ""; }
  $("#openCart").onclick = abrirCarrito; $("#closeCart").onclick = cerrarCarrito; $("#overlay").onclick = cerrarCarrito;

  // ---------- cupón de bienvenida ----------
  function abrirCupon() {
    const ya = LS.get("bt_cupon_pedido", null);
    if (ya) return mostrarCodigo(ya.codigo, ya.porcentaje, false);
    const c = cupones.find((x) => x.codigo === C.CUPON_BIENVENIDA) || cupones[0];
    const pct = c ? c.porcentaje : 20;
    $("#cbox").innerHTML = `<button class="x" data-close aria-label="Cerrar">✕</button>
      <div class="cb-big">${pct}<span>%</span><small>OFF</small></div>
      <h3>Tu cupón de bienvenida</h3>
      <p>Déjanos tu nombre y tu WhatsApp y recibe ${pct}% de descuento en tu compra.</p>
      <form id="cform">
        <div class="field"><label for="cfN">Nombre</label><input id="cfN" required maxlength="80" autocomplete="name"></div>
        <div class="field"><label for="cfT">WhatsApp</label><input id="cfT" required inputmode="tel" maxlength="20" autocomplete="tel" placeholder="300 000 0000"></div>
        <button class="btn lime full" id="cfB">Quiero mi cupón</button>
      </form>
      <p class="fine">Usaremos tu número solo para enviarte promociones de BaraTodos. Puedes pedir que te saquemos cuando quieras.</p>`;
    abrir("#cmodal"); setTimeout(() => $("#cfN")?.focus(), 200);
    LS.set("bt_cupon_visto", Date.now());
  }
  $("#cbox").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = $("#cfN").value.trim(), tel = $("#cfT").value.replace(/[^\d+]/g, "");
    if (tel.replace(/\D/g, "").length < 7) { toast("Escribe un WhatsApp válido"); return; }
    const c = cupones.find((x) => x.codigo === C.CUPON_BIENVENIDA) || cupones[0] || { codigo: C.CUPON_BIENVENIDA, porcentaje: 20 };
    $("#cfB").disabled = true; $("#cfB").textContent = "Generando…";
    try { await S.pedirCupon({ nombre, telefono: tel, cupon: c.codigo }); } catch (err) { console.warn(err); }
    LS.set("bt_cupon_pedido", { codigo: c.codigo, porcentaje: c.porcentaje });
    mostrarCodigo(c.codigo, c.porcentaje, true);
  });
  function mostrarCodigo(codigo, pct, fiesta) {
    const colores = ["#d7ff3a", "#ffffff", "#25d366", "#ff5a4e", "#9aa0ff"];
    $("#cbox").innerHTML = `<button class="x" data-close aria-label="Cerrar">✕</button>
      ${fiesta ? `<div class="confetti">${Array.from({ length: 40 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colores[i % 5]};animation-delay:${Math.random() * 0.5}s;animation-duration:${1.2 + Math.random()}s"></i>`).join("")}</div>` : ""}
      <h3>¡Listo! Este es tu cupón</h3>
      <p>${pct}% de descuento en tu pedido.</p>
      <div class="code">${esc(codigo)}</div>
      <div style="display:grid;gap:10px">
        <button class="btn lime full" id="usarCupon">Usar ahora en mi carrito</button>
        <button class="btn ghost full" id="copiarCupon">Copiar código</button>
      </div>`;
    abrir("#cmodal");
    $("#usarCupon").onclick = () => { if (aplicarCupon(codigo) !== false) { cerrar("#cmodal"); abrirCarrito(); } };
    $("#copiarCupon").onclick = () => { navigator.clipboard?.writeText(codigo).then(() => toast("Código copiado ✓"), () => toast(codigo)); };
  }
  // aparece solo una vez, a los 15 s o cuando la persona baja hasta el catálogo
  function autoCupon() {
    if (LS.get("bt_cupon_visto", 0) || LS.get("bt_cupon_pedido", null) || cupon) return;
    if ($$(".modal.on").length || $("#drawer").classList.contains("on")) return setTimeout(autoCupon, 8000);
    abrirCupon();
  }
  setTimeout(autoCupon, 15000);

  // ---------- premium ----------
  $("#premiumBtn").onclick = () => {
    $("#cbox").innerHTML = `<button class="x" data-close aria-label="Cerrar">✕</button>
      <span class="eyebrow" style="color:var(--lime)">Muy pronto</span>
      <h3 style="margin-top:10px">BaraTodos Premium</h3>
      <p>Prendas de la mejor calidad, alto gramaje y acabados premium. Escríbenos y te avisamos primero cuando salga.</p>
      <a class="btn lime full" target="_blank" rel="noopener" href="${waUrl("Hola BaraTodos 👋 Quiero que me avisen cuando salga la línea Premium.")}">Avisarme por WhatsApp</a>`;
    abrir("#cmodal");
  };

  // ---------- mayoristas ----------
  function pintarEscala() {
    if (!escala.length) return;
    const min = escala[0].desde, best = escala[escala.length - 1];
    $$(".minMay").forEach((e) => (e.textContent = min));
    $("#perkMay").innerHTML = `<b>${fmt(best.precio)}</b><span>por mayor, desde ${best.desde} prendas</span>`;
    $("#escala").innerHTML = `<div class="tier"><small>1 a ${min - 1} prendas</small><b>${fmt(C.PRECIO_BASE)}</b><span>al detal</span></div>` +
      escala.map((t, i) => `<div class="tier ${i === escala.length - 1 ? "best" : ""}"><small>${escala[i + 1] ? `${t.desde} a ${escala[i + 1].desde - 1}` : `${t.desde} o más`} prendas</small><b>${fmt(t.precio)}</b><span>por prenda · ahorras ${Math.round((1 - t.precio / C.PRECIO_BASE) * 100)}%</span></div>`).join("");
    $("#escala").hidden = false;
  }
  $("#leadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const lead = { nombre: $("#lNombre").value.trim(), telefono: $("#lTel").value.trim(), ciudad: $("#lCiudad").value.trim(), tipo_negocio: $("#lTipo").value, cantidad: $("#lCant").value, mensaje: $("#lMsg").value.trim() };
    const w = window.open("about:blank", "_blank");
    try { await S.registrarMayorista(lead); } catch (err) { console.warn(err); }
    const txt = `Hola BaraTodos 👋 Quiero comprar al por mayor.\n\nNombre: ${lead.nombre}\nWhatsApp: ${lead.telefono}\nCiudad: ${lead.ciudad}\nCómo vendo: ${lead.tipo_negocio}\nCantidad: ${lead.cantidad}${lead.mensaje ? "\nMe interesa: " + lead.mensaje : ""}`;
    if (w) w.location = waUrl(txt); else location.href = waUrl(txt);
    e.target.reset(); toast("¡Listo! Te abrimos WhatsApp ✓");
  });

  // ---------- carga ----------
  $("#grid").innerHTML = Array.from({ length: 8 }, () => `<div class="skel"></div>`).join("");
  $("#rail").innerHTML = Array.from({ length: 5 }, () => `<div class="card"><div class="skel"></div></div>`).join("");
  observe();
  (async () => {
    try {
      const [ps, cs, es] = await Promise.all([S.productos(), S.cupones().catch(() => []), S.preciosMayorista().catch(() => [])]);
      escala = (es || []).filter((t) => t.activo !== false).sort((a, b) => a.desde - b.desde);
      productos = ps.filter((p) => !p.linea || p.linea === C.LINEA);
      cupones = cs;
      if (cupon && !cupones.some((x) => x.codigo === cupon.codigo)) cupon = null;
      cart = cart.filter((i) => productos.some((p) => p.id === i.id));
      guardarCart();
    } catch (err) { console.error(err); $("#grid").innerHTML = `<div class="empty">No pudimos cargar el catálogo. Revisa tu conexión o escríbenos por WhatsApp.</div>`; return; }
    pintarEscala(); pintarHero(); pintarGeneros(); pintarRail(); pintarFiltros(); pintarGrid(); pintarCarrito(); observe();
  })();
})();
