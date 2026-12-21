// Capa de datos: usa Supabase si está configurado; si no, modo demo (catálogo inicial + localStorage).
(function () {
  const C = window.TODOA20;
  const hasSupa = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
  const sb = hasSupa ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
  const DEMO_KEY = "todoa20_demo_productos";
  const DEMO_LEADS = "todoa20_demo_mayoristas";
  const DEMO_LINEAS = "todoa20_demo_lineas";

  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

  let seedCache = null;
  async function seed() {
    if (seedCache) return seedCache;
    const r = await fetch("data/productos.json");
    const rows = await r.json();
    const base = Date.now();
    seedCache = rows.map((p, i) => ({
      ...p, codigo: p.id, id: p.id, agotado: false, tallas: "",
      created_at: new Date(base - i * 60000).toISOString(),
    }));
    return seedCache;
  }
  async function demoProducts() {
    const saved = ls.get(DEMO_KEY, null);
    if (saved) return saved;
    const s = await seed();
    ls.set(DEMO_KEY, s);
    return s;
  }
  const DEFAULT_LINEAS = [
    { slug: "todo-a-20", nombre: "BaraTodos", precio_base: 20000, activa: true, orden: 0 },
    { slug: "premium-1-1", nombre: "Premium", precio_base: 45000, activa: false, orden: 1 },
  ];

  const Store = {
    mode: hasSupa ? "supabase" : "demo",
    sb,

    async productos({ todos = false } = {}) {
      if (sb) {
        let q = sb.from("productos").select("*").order("orden", { ascending: true }).order("created_at", { ascending: false });
        if (!todos) q = q.eq("activo", true);
        const { data, error } = await q;
        if (error) throw error;
        return data;
      }
      const all = await demoProducts();
      return todos ? all : all.filter((p) => p.activo);
    },

    async lineas() {
      if (sb) {
        const { data, error } = await sb.from("lineas").select("*").order("orden");
        if (error) throw error;
        return data;
      }
      return ls.get(DEMO_LINEAS, DEFAULT_LINEAS);
    },

    async guardarLinea(l) {
      if (sb) {
        const { error } = await sb.from("lineas").upsert(l);
        if (error) throw error;
        return;
      }
      const all = ls.get(DEMO_LINEAS, DEFAULT_LINEAS);
      const i = all.findIndex((x) => x.slug === l.slug);
      if (i >= 0) all[i] = { ...all[i], ...l }; else all.push(l);
      ls.set(DEMO_LINEAS, all);
    },

    async guardarProducto(p) {
      if (sb) {
        const { id, ...row } = p;
        const q = id ? sb.from("productos").update(row).eq("id", id) : sb.from("productos").insert(row);
        const { data, error } = await q.select().single();
        if (error) throw error;
        return data;
      }
      const all = await demoProducts();
      if (!p.id) { p = { ...p, id: uid(), created_at: new Date().toISOString() }; all.unshift(p); }
      else { const i = all.findIndex((x) => x.id === p.id); all[i] = { ...all[i], ...p }; }
      ls.set(DEMO_KEY, all);
      return p;
    },

    async borrarProducto(id) {
      if (sb) {
        const { error } = await sb.from("productos").delete().eq("id", id);
        if (error) throw error;
        return;
      }
      ls.set(DEMO_KEY, (await demoProducts()).filter((p) => p.id !== id));
    },

    // Sube una imagen (Blob) y devuelve su URL pública
    async subirImagen(blob) {
      if (sb) {
        const type = blob.type || "image/jpeg", ext = type === "image/webp" ? "webp" : type === "image/png" ? "png" : "jpg";
        const path = `prendas/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await sb.storage.from("prendas").upload(path, blob, { contentType: type, upsert: false });
        if (error) throw error;
        return sb.storage.from("prendas").getPublicUrl(path).data.publicUrl;
      }
      // demo: guarda como data URL (solo en este navegador)
      return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
    },

    async registrarMayorista(lead) {
      if (sb) {
        const { error } = await sb.from("mayoristas").insert(lead);
        if (error) throw error;
        return;
      }
      const all = ls.get(DEMO_LEADS, []);
      all.unshift({ ...lead, id: uid(), created_at: new Date().toISOString() });
      ls.set(DEMO_LEADS, all);
    },

    // ---- Precios mayoristas por cantidad ----
    async preciosMayorista({ todos = false } = {}) {
      const def = [{ desde: 10, precio: 16000, activo: true }, { desde: 30, precio: 14000, activo: true }, { desde: 60, precio: 12000, activo: true }];
      if (sb) {
        let q = sb.from("precios_mayorista").select("*").order("desde");
        if (!todos) q = q.eq("activo", true);
        const { data, error } = await q;
        if (error) throw error;
        return data;
      }
      const all = ls.get("bt_demo_may", def); return todos ? all : all.filter((x) => x.activo);
    },
    async guardarPrecioMay(t, desdeAnterior) {
      if (sb) {
        if (desdeAnterior && desdeAnterior !== t.desde) { const { error: e1 } = await sb.from("precios_mayorista").delete().eq("desde", desdeAnterior); if (e1) throw e1; }
        const { error } = await sb.from("precios_mayorista").upsert(t); if (error) throw error; return;
      }
      let all = (await this.preciosMayorista({ todos: true })).filter((x) => x.desde !== (desdeAnterior || t.desde) && x.desde !== t.desde);
      all.push(t); all.sort((a, b) => a.desde - b.desde); ls.set("bt_demo_may", all);
    },
    async borrarPrecioMay(desde) {
      if (sb) { const { error } = await sb.from("precios_mayorista").delete().eq("desde", desde); if (error) throw error; return; }
      ls.set("bt_demo_may", (await this.preciosMayorista({ todos: true })).filter((x) => x.desde !== desde));
    },

    // ---- Cupones ----
    async cupones({ todos = false } = {}) {
      if (sb) {
        let q = sb.from("cupones").select("*").order("created_at");
        if (!todos) q = q.eq("activo", true);
        const { data, error } = await q;
        if (error) throw error;
        return data;
      }
      return ls.get("bt_demo_cupones", [{ codigo: "BARA20", porcentaje: 20, activo: true, descripcion: "Cupón de bienvenida" }]);
    },
    async guardarCupon(c) {
      c = { ...c, codigo: String(c.codigo || "").trim().toUpperCase() };
      if (sb) { const { error } = await sb.from("cupones").upsert(c); if (error) throw error; return; }
      const all = await this.cupones({ todos: true }); const i = all.findIndex((x) => x.codigo === c.codigo);
      if (i >= 0) all[i] = { ...all[i], ...c }; else all.push(c); ls.set("bt_demo_cupones", all);
    },
    async borrarCupon(codigo) {
      if (sb) { const { error } = await sb.from("cupones").delete().eq("codigo", codigo); if (error) throw error; return; }
      ls.set("bt_demo_cupones", (await this.cupones({ todos: true })).filter((x) => x.codigo !== codigo));
    },
    async pedirCupon(lead) {
      if (sb) { const { error } = await sb.from("leads_cupon").insert(lead); if (error) throw error; return; }
      const all = ls.get("bt_demo_leads_cupon", []); all.unshift({ ...lead, id: uid(), created_at: new Date().toISOString() }); ls.set("bt_demo_leads_cupon", all);
    },
    async leadsCupon() {
      if (sb) { const { data, error } = await sb.from("leads_cupon").select("*").order("created_at", { ascending: false }); if (error) throw error; return data; }
      return ls.get("bt_demo_leads_cupon", []);
    },
    async borrarLeadCupon(id) {
      if (sb) { const { error } = await sb.from("leads_cupon").delete().eq("id", id); if (error) throw error; return; }
      ls.set("bt_demo_leads_cupon", ls.get("bt_demo_leads_cupon", []).filter((x) => x.id !== id));
    },

    async mayoristas() {
      if (sb) {
        const { data, error } = await sb.from("mayoristas").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        return data;
      }
      return ls.get(DEMO_LEADS, []);
    },

    async borrarMayorista(id) {
      if (sb) { const { error } = await sb.from("mayoristas").delete().eq("id", id); if (error) throw error; return; }
      ls.set(DEMO_LEADS, ls.get(DEMO_LEADS, []).filter((x) => x.id !== id));
    },

    // ---- Sesión de administrador ----
    async sesion() {
      if (sb) { const { data } = await sb.auth.getSession(); return data.session; }
      return ls.get("todoa20_demo_sesion", null);
    },
    // Acceso con Google (Gmail)
    async entrarGoogle() {
      if (sb) {
        const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } } });
        if (error) throw error;
        return null;
      }
      const s = { user: { email: "demo@gmail.com" }, demo: true };
      ls.set("todoa20_demo_sesion", s);
      return s;
    },
    // ¿Este correo está en la lista de administradores permitidos?
    async puedeEntrar(email) {
      if (!sb) return true;
      const { data, error } = await sb.rpc("puede_entrar", { correo: email });
      if (error) throw error;
      return data === true;
    },
    async admins() {
      if (!sb) return ls.get("todoa20_demo_admins", [{ email: "demo@gmail.com", agregado_en: new Date().toISOString() }]);
      const { data, error } = await sb.from("admins").select("*").order("agregado_en");
      if (error) throw error;
      return data;
    },
    async agregarAdmin(email) {
      email = email.trim().toLowerCase();
      if (!sb) { const a = await this.admins(); a.push({ email, agregado_en: new Date().toISOString() }); ls.set("todoa20_demo_admins", a); return; }
      const { error } = await sb.from("admins").insert({ email });
      if (error) throw error;
    },
    async quitarAdmin(email) {
      if (!sb) { ls.set("todoa20_demo_admins", (await this.admins()).filter((x) => x.email !== email)); return; }
      const { error } = await sb.from("admins").delete().eq("email", email);
      if (error) throw error;
    },
    // Enlace de acceso al correo (sin contraseña) — solo a correos autorizados
    async enlaceCorreo(email) {
      if (sb) {
        if (!(await this.puedeEntrar(email))) { const e = new Error("NO_AUTORIZADO"); e.code = "NO_AUTORIZADO"; throw e; }
        const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
        if (error) throw error;
        return null;
      }
      const s = { user: { email }, demo: true };
      ls.set("todoa20_demo_sesion", s);
      return s;
    },
    async esAdmin() {
      if (!sb) return true;
      const { data, error } = await sb.rpc("es_admin");
      return !error && data === true;
    },
    onAuth(cb) { if (sb) sb.auth.onAuthStateChange(() => cb()); },
    async salir() {
      if (sb) await sb.auth.signOut();
      localStorage.removeItem("todoa20_demo_sesion");
    },
    reiniciarDemo() { [DEMO_KEY, DEMO_LEADS, DEMO_LINEAS].forEach((k) => localStorage.removeItem(k)); },
  };

  Store.fmt = (n) => "$" + Number(n || 0).toLocaleString("es-CO");
  Store.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.Store = Store;
})();
