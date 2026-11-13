(function () {
  const C = window.TODOA20, S = window.Store, $ = (s) => document.querySelector(s);
  let productos = [], lineas = [], editando = null, blob = null;

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2000); }
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  if (S.mode === "demo") $("#demoBar").hidden = false;
  if (S.mode !== "demo" && !C.GOOGLE_LOGIN) { $("#googleBtn").hidden = true; $("#googleBtn").nextElementSibling.hidden = true; }

  // ---------- sesión ----------
  async function start() {
    const s = await S.sesion();
    if (s && !(await S.esAdmin())) {
      $("#loginErr").textContent = `El correo ${s.user?.email || ""} no tiene permiso de administrador.`;
      $("#loginErr").hidden = false; await S.salir();
      $("#loginView").hidden = false; $("#appView").hidden = true; return;
    }
    $("#loginView").hidden = !!s; $("#appView").hidden = !s;
    if (s) { $("#who").textContent = s.user?.email || ""; await cargar(); }
  }
  $("#googleBtn").onclick = async () => {
    $("#loginErr").hidden = true;
    try { const s = await S.entrarGoogle(); if (s) start(); }
    catch (err) { $("#loginErr").textContent = "No se pudo abrir Google: " + err.message; $("#loginErr").hidden = false; }
  };
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault(); $("#loginErr").hidden = true; $("#loginOk").hidden = true;
    const email = $("#email").value.trim();
    try {
      const s = await S.enlaceCorreo(email);
      if (s) return start();
      $("#loginOk").textContent = `Te enviamos un enlace a ${email}. Ábrelo desde este mismo dispositivo para entrar.`; $("#loginOk").hidden = false;
    } catch (err) {
      $("#loginErr").textContent = err.code === "NO_AUTORIZADO"
        ? "Este correo no está autorizado para entrar al administrador."
        : /rate|seconds|limit/i.test(err.message) ? "Ya se enviaron varios enlaces. Espera unos minutos y vuelve a intentar." : "No se pudo enviar el enlace: " + err.message;
      $("#loginErr").hidden = false;
    }
  });
  $("#logout").onclick = async () => { await S.salir(); start(); };
  // Cierre automático por inactividad (30 minutos)
  const LIMITE = 30 * 60 * 1000; let ultimo = Date.now();
  ["click", "keydown", "touchstart", "scroll"].forEach((ev) => document.addEventListener(ev, () => (ultimo = Date.now()), { passive: true }));
  setInterval(async () => {
    if (!$("#appView").hidden && Date.now() - ultimo > LIMITE) {
      await S.salir(); await start();
      $("#loginErr").textContent = "Tu sesión se cerró por inactividad. Vuelve a pedir tu enlace."; $("#loginErr").hidden = false;
    }
  }, 60000);
  let iniciado = false;
  S.onAuth(() => { if (iniciado) start(); });

  // ---------- pestañas ----------
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => {
    document.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("on", x === b));
    document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
    if (b.dataset.tab === "mayoristas") cargarLeads();
    if (b.dataset.tab === "accesos") cargarAdmins();
  }));

  async function cargar() {
    try { [productos, lineas] = await Promise.all([S.productos({ todos: true }), S.lineas()]); }
    catch (err) { console.error(err); toast("Error cargando datos: " + err.message); return; }
    pintar(); pintarLineas();
  }

  // ---------- prendas ----------
  function pintar() {
    const q = $("#aq").value.toLowerCase(), f = $("#afil").value;
    const vis = productos.filter((p) => p.activo).length;
    $("#stats").innerHTML = `<div class="stat"><b>${productos.length}</b>prendas</div><div class="stat"><b>${vis}</b>visibles</div><div class="stat"><b>${productos.filter((p) => p.nuevo).length}</b>en "Lo nuevo"</div><div class="stat"><b>${productos.filter((p) => p.agotado).length}</b>agotadas</div>`;
    const list = productos.filter((p) => (!q || (p.nombre + p.categoria + (p.tallas || "")).toLowerCase().includes(q)) &&
      (!f || (f === "activo" && p.activo) || (f === "oculto" && !p.activo) || (f === "nuevo" && p.nuevo) || (f === "agotado" && p.agotado)));
    const ln = (s) => (lineas.find((l) => l.slug === s) || {}).nombre || s;
    $("#alist").innerHTML = list.map((p) => `<div class="arow ${p.activo ? "" : "off"}">
      <img src="${S.esc(p.imagen_url)}" alt="" loading="lazy">
      <div><b>${S.esc(p.categoria)} · Ref ${S.esc(String(p.codigo || p.id).slice(0, 6).toUpperCase())}</b><div class="meta">${S.esc(p.genero || "")} · ${p.tallas ? "Tallas: " + S.esc(p.tallas) : "<i>Sin tallas</i>"} · ${S.esc(ln(p.linea))} · ${S.fmt(p.precio)}${p.nombre ? " · " + S.esc(p.nombre) : ""}</div></div>
      <div class="acts">
        <button class="tg pink ${p.nuevo ? "on" : ""}" data-t="nuevo" data-id="${p.id}">Nuevo</button>
        <button class="tg ${p.activo ? "on" : ""}" data-t="activo" data-id="${p.id}">${p.activo ? "Visible" : "Oculta"}</button>
        <button class="tg ${p.agotado ? "on" : ""}" data-t="agotado" data-id="${p.id}">Agotado</button>
        <button class="tg" data-edit="${p.id}">Editar</button>
        <button class="tg danger" data-del="${p.id}">Borrar</button>
      </div></div>`).join("") || `<div class="empty">No hay prendas con ese filtro.</div>`;
  }
  $("#aq").oninput = pintar; $("#afil").onchange = pintar;

  $("#alist").addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.id || b.dataset.edit || b.dataset.del;
    const p = productos.find((x) => String(x.id) === id); if (!p) return;
    if (b.dataset.t) {
      const campo = b.dataset.t; p[campo] = !p[campo]; pintar();
      try { await S.guardarProducto({ id: p.id, [campo]: p[campo] }); } catch (err) { p[campo] = !p[campo]; pintar(); toast("No se pudo guardar: " + err.message); }
    } else if (b.dataset.edit) abrir(p);
    else if (b.dataset.del) {
      if (!confirm(`¿Borrar esta prenda (${p.categoria}) del catálogo? (Si solo quieres esconderla, usa "Visible")`)) return;
      try { await S.borrarProducto(p.id); productos = productos.filter((x) => x !== p); pintar(); toast("Prenda borrada"); }
      catch (err) { toast("No se pudo borrar: " + err.message); }
    }
  });

  // ---------- editor ----------
  function opcionesLinea(sel) {
    $("#fLinea").innerHTML = lineas.map((l) => `<option value="${S.esc(l.slug)}" ${l.slug === sel ? "selected" : ""}>${S.esc(l.nombre)}${l.activa ? "" : " (inactiva)"}</option>`).join("");
  }
  function abrir(p) {
    editando = p || null; blob = null;
    $("#ftitle").textContent = p ? "Editar prenda" : "Nueva prenda";
    $("#cats").innerHTML = [...new Set(productos.map((x) => x.categoria))].sort().map((c) => `<option value="${S.esc(c)}">`).join("");
    opcionesLinea(p ? p.linea : (lineas.find((l) => l.activa) || {}).slug || "todo-a-20");
    $("#fNombre").value = p?.nombre || ""; $("#fCat").value = p?.categoria || ""; $("#fGen").value = p?.genero || "Mujer";
    $("#fPrecio").value = p?.precio ?? ((lineas.find((l) => l.slug === $("#fLinea").value) || {}).precio_base || C.PRECIO_BASE);
    $("#fTallas").value = p?.tallas || ""; $("#fDesc").value = p?.descripcion || "";
    $("#fNuevo").checked = p ? !!p.nuevo : true; $("#fActivo").checked = p ? !!p.activo : true; $("#fAgotado").checked = !!p?.agotado;
    $("#prev").hidden = !p; $("#prev").src = p?.imagen_url || ""; $("#dropTxt").hidden = !!p;
    $("#file").value = ""; $("#ferr").hidden = true;
    $("#editor").classList.add("on"); setTimeout(() => $("#fNombre").focus(), 50);
  }
  $("#nueva").onclick = () => abrir(null);
  $("#cancel").onclick = () => $("#editor").classList.remove("on");
  $("#fLinea").onchange = () => { const l = lineas.find((x) => x.slug === $("#fLinea").value); if (l && !editando) $("#fPrecio").value = l.precio_base; };

  // procesa la foto: cuadrada 1000x1000 con fondo blanco y aclarado del fondo
  async function procesar(file, mejorar) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    const N = 1000, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, N, N);
    const k = Math.min((N * 0.9) / img.width, (N * 0.9) / img.height);
    const w = img.width * k, h = img.height * k;
    ctx.drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
    if (mejorar) {
      const d = ctx.getImageData(0, 0, N, N), px = d.data;
      const x0 = Math.round((N - w) / 2), y0 = Math.round((N - h) / 2), b = 16, samples = [[], [], []];
      for (let y = y0; y < y0 + h; y += 4) for (let x = x0; x < x0 + w; x += 4) {
        if (x - x0 > b && x0 + w - x > b && y - y0 > b && y0 + h - y > b) continue;
        const i = (y * N + x) * 4; samples[0].push(px[i]); samples[1].push(px[i + 1]); samples[2].push(px[i + 2]);
      }
      const ref = samples.map((s) => { s.sort((a, b) => a - b); return Math.max(60, s[Math.floor(s.length * 0.7)] || 255); });
      const g = ref.map((r) => 250 / r);
      for (let i = 0; i < px.length; i += 4) {
        let r = px[i] * g[0], gg = px[i + 1] * g[1], bb = px[i + 2] * g[2];
        const lum = (r + gg + bb) / 3, t = Math.min(1, Math.max(0, (lum - 218) / 30));
        px[i] = Math.min(255, r * (1 - t) + 255 * t); px[i + 1] = Math.min(255, gg * (1 - t) + 255 * t); px[i + 2] = Math.min(255, bb * (1 - t) + 255 * t);
      }
      ctx.putImageData(d, 0, 0);
    }
    return await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.86));
  }
  async function elegir(file) {
    if (!file || !file.type.startsWith("image/")) return;
    blob = await procesar(file, $("#mejorar").checked); blob._src = file;
    $("#prev").src = URL.createObjectURL(blob); $("#prev").hidden = false; $("#dropTxt").hidden = true;
  }
  $("#file").onchange = (e) => elegir(e.target.files[0]);
  $("#mejorar").onchange = () => { if (blob?._src) elegir(blob._src); };
  const drop = $("#drop");
  ["dragover", "dragenter"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.style.borderColor = "var(--ink)"; }));
  drop.addEventListener("dragleave", () => (drop.style.borderColor = ""));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.style.borderColor = ""; elegir(e.dataTransfer.files[0]); });

  $("#pform").addEventListener("submit", async (e) => {
    e.preventDefault(); $("#ferr").hidden = true;
    if (!blob && !editando) { $("#ferr").textContent = "Sube una foto de la prenda."; $("#ferr").hidden = false; return; }
    const btn = $("#saveBtn"); btn.disabled = true; btn.textContent = "Guardando…";
    try {
      const row = {
        nombre: $("#fNombre").value.trim() || $("#fCat").value.trim(), genero: $("#fGen").value, categoria: $("#fCat").value.trim(), linea: $("#fLinea").value,
        precio: +$("#fPrecio").value, tallas: $("#fTallas").value.trim(), descripcion: $("#fDesc").value.trim(),
        nuevo: $("#fNuevo").checked, activo: $("#fActivo").checked, agotado: $("#fAgotado").checked,
      };
      if (blob) row.imagen_url = await S.subirImagen(blob);
      if (editando) row.id = editando.id; else row.orden = -Math.floor(Date.now() / 1000);
      const saved = await S.guardarProducto(row);
      if (editando) Object.assign(editando, row); else productos.unshift(saved || row);
      $("#editor").classList.remove("on"); pintar(); toast(editando ? "Cambios guardados ✓" : "¡Prenda agregada a la tienda! ✓");
    } catch (err) {
      console.error(err); $("#ferr").textContent = "No se pudo guardar: " + err.message; $("#ferr").hidden = false;
    } finally { btn.disabled = false; btn.textContent = "Guardar prenda"; }
  });

  // ---------- mayoristas ----------
  async function cargarLeads() {
    let leads = [];
    try { leads = await S.mayoristas(); } catch (err) { toast("Error: " + err.message); }
    $("#leads").innerHTML = leads.map((l) => {
      const tel = String(l.telefono || "").replace(/\D/g, ""); const telWa = tel.length === 10 ? "57" + tel : tel;
      return `<tr><td>${new Date(l.created_at).toLocaleDateString("es-CO")}</td><td><b>${S.esc(l.nombre)}</b></td>
      <td><a href="https://wa.me/${telWa}" target="_blank" rel="noopener">${S.esc(l.telefono)}</a></td><td>${S.esc(l.ciudad)}</td>
      <td>${S.esc(l.tipo_negocio)}</td><td>${S.esc(l.cantidad)}</td><td>${S.esc(l.mensaje)}</td>
      <td><button class="tg danger" data-dl="${l.id}">Borrar</button></td></tr>`;
    }).join("") || `<tr><td colspan="8" class="empty">Aún no hay contactos mayoristas.</td></tr>`;
  }
  $("#leads").addEventListener("click", async (e) => {
    const id = e.target.dataset.dl; if (!id || !confirm("¿Borrar este contacto?")) return;
    try { await S.borrarMayorista(id); cargarLeads(); } catch (err) { toast("Error: " + err.message); }
  });

  // ---------- accesos (correos permitidos) ----------
  async function cargarAdmins() {
    let lista = [];
    try { lista = await S.admins(); } catch (err) { toast("Error: " + err.message); }
    const yo = ($("#who").textContent || "").toLowerCase();
    $("#alist2").innerHTML = lista.map((x) => `<div class="arow" style="grid-template-columns:1fr auto">
      <div><b>${S.esc(x.email)}</b>${x.email === yo ? ' <span class="tg on" style="padding:2px 8px">tú</span>' : ""}
        <div class="meta">Agregado ${new Date(x.agregado_en).toLocaleDateString("es-CO")}${x.agregado_por ? " por " + S.esc(x.agregado_por) : ""}</div></div>
      <div class="acts">${lista.length > 1 ? `<button class="tg danger" data-qa="${S.esc(x.email)}">Quitar acceso</button>` : '<span class="meta">Único administrador</span>'}</div></div>`).join("");
  }
  $("#alist2").addEventListener("click", async (e) => {
    const em = e.target.dataset.qa; if (!em) return;
    const yo = ($("#who").textContent || "").toLowerCase();
    if (!confirm(em === yo ? "¿Quitarte TU propio acceso? Se cerrará tu sesión." : `¿Quitarle el acceso a ${em}?`)) return;
    try { await S.quitarAdmin(em); toast("Acceso quitado"); if (em === yo) { await S.salir(); return start(); } cargarAdmins(); }
    catch (err) { toast("No se pudo: " + err.message); }
  });
  $("#adminForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const em = $("#nuevoAdmin").value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast("Escribe un correo válido");
    if (!confirm(`¿Dar acceso de administrador a ${em}? Podrá agregar, editar y borrar prendas.`)) return;
    try { await S.agregarAdmin(em); e.target.reset(); toast("Acceso agregado ✓"); cargarAdmins(); }
    catch (err) { toast(/duplicate/i.test(err.message) ? "Ese correo ya tiene acceso" : "No se pudo: " + err.message); }
  });

  // ---------- líneas ----------
  function pintarLineas() {
    $("#llist").innerHTML = lineas.map((l) => `<div class="arow" style="grid-template-columns:1fr auto">
      <div><b>${S.esc(l.nombre)}</b><div class="meta">Precio base ${S.fmt(l.precio_base)} · ${productos.filter((p) => p.linea === l.slug).length} prendas</div></div>
      <div class="acts"><button class="tg ${l.activa ? "on" : ""}" data-ls="${S.esc(l.slug)}">${l.activa ? "Activa en tienda" : "Inactiva"}</button>
      <button class="tg" data-lp="${S.esc(l.slug)}">Cambiar precio</button></div></div>`).join("");
  }
  $("#llist").addEventListener("click", async (e) => {
    const s = e.target.dataset.ls || e.target.dataset.lp; const l = lineas.find((x) => x.slug === s); if (!l) return;
    if (e.target.dataset.ls) l.activa = !l.activa;
    else { const v = prompt(`Nuevo precio base para "${l.nombre}"`, l.precio_base); if (!v || isNaN(+v)) return; l.precio_base = +v; }
    try { await S.guardarLinea(l); pintarLineas(); toast("Línea actualizada ✓"); } catch (err) { toast("Error: " + err.message); }
  });
  $("#lineaForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const l = { slug: slug($("#lnNombre").value), nombre: $("#lnNombre").value.trim(), precio_base: +$("#lnPrecio").value, activa: false, orden: lineas.length };
    if (!l.slug || lineas.some((x) => x.slug === l.slug)) return toast("Esa línea ya existe");
    try { await S.guardarLinea(l); lineas.push(l); pintarLineas(); e.target.reset(); toast("Línea creada (inactiva) ✓"); } catch (err) { toast("Error: " + err.message); }
  });

  start().then(() => (iniciado = true));
})();
