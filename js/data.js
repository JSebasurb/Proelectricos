/* Proeléctricos Popayán · CAPA DE DATOS
   Todo el sitio habla con `DB`. Hoy funciona en modo LOCAL (demo, solo en este navegador).
   Cuando elijan la base de datos real, se conecta en el adaptador `remote` (API REST) o se agrega otro adaptador. */
const DB = (() => {
  const P = "pe_db_";
  const rd = (k, d) => { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const cfg = Object.assign({ adapter: "local", apiUrl: "", apiKey: "" }, rd("cfg", {}));
  const now = () => new Date().toISOString();
  const norm = s => String(s || "").trim().toLowerCase();
  const rnd = () => Array.from(crypto.getRandomValues(new Uint32Array(3))).join("");
  const sha = async t => {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return String(h >>> 0);
  };
  const strip = ({ hash, salt, ...u }) => u;

  /* ---- Adaptador LOCAL (demo): guarda en localStorage. Las claves se guardan con sal + SHA-256,
         pero NO es seguridad real: cualquiera con acceso al navegador puede leer/cambiar los datos. ---- */
  const local = {
    label: "Local (demo en este navegador)",
    async ping() { return { ok: true, msg: "Modo local activo: los datos viven solo en este navegador." }; },
    async listProducts() { return rd("products", []); },
    async saveProduct(p) {
      const l = rd("products", []), i = l.findIndex(x => x.sku === p.sku);
      p.actualizado = now(); if (i >= 0) l[i] = Object.assign({}, l[i], p); else l.push(p);
      if (!wr("products", l)) throw new Error("El navegador se quedó sin espacio. Usa fotos más pequeñas o conecta la base de datos."); return p;
    },
    async deleteProduct(sku) { wr("products", rd("products", []).filter(x => x.sku !== sku)); },
    async listUsers() { return rd("users", []).map(strip); },
    async deleteUser(email) { wr("users", rd("users", []).filter(u => u.email !== norm(email))); },
    async register(d) {
      const l = rd("users", []), email = norm(d.email);
      if (l.some(u => u.email === email)) throw new Error("exists");
      const salt = rnd();
      const u = { id: rnd(), nombre: d.nombre.trim(), email, telefono: d.telefono.trim(), tipo: d.tipo, consentimiento: true, creado: now(), salt, hash: await sha(salt + d.password) };
      l.push(u); wr("users", l); return strip(u);
    },
    async login(email, password) {
      const u = rd("users", []).find(x => x.email === norm(email));
      if (!u || u.hash !== await sha(u.salt + password)) throw new Error("bad");
      return strip(u);
    },
    async adminExists() { return !!rd("admin", null); },
    async adminSetup(pass) { const salt = rnd(); wr("admin", { salt, hash: await sha(salt + pass) }); },
    async adminLogin(pass) { const a = rd("admin", null); return !!a && a.hash === await sha(a.salt + pass); },
    async exportAll() { return { version: 1, exportado: now(), productos: rd("products", []), usuarios: rd("users", []).map(strip) }; },
    async importAll(o) { if (o && Array.isArray(o.productos)) wr("products", o.productos); },
    async wipe() { ["products", "users", "admin"].forEach(k => { try { localStorage.removeItem(P + k); } catch (_) {} }); }
  };

  /* ---- Adaptador REMOTO (plantilla REST, sin probar). Endpoints esperados:
         GET /health · GET /products · PUT /products/:sku · DELETE /products/:sku
         GET /users · DELETE /users/:email · POST /auth/register · POST /auth/login · POST /auth/admin
         GET /export · POST /import
         IMPORTANTE: la autenticación y los permisos deben validarse en el SERVIDOR. ---- */
  const remote = {
    label: "API REST (por conectar)",
    async req(path, opt = {}) {
      if (!cfg.apiUrl) throw new Error("Falta la URL de la API");
      const r = await fetch(cfg.apiUrl.replace(/\/$/, "") + path, Object.assign({}, opt, {
        headers: Object.assign({ "Content-Type": "application/json" }, cfg.apiKey ? { Authorization: "Bearer " + cfg.apiKey } : {})
      }));
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.status === 204 ? null : r.json();
    },
    ping() { return this.req("/health").then(() => ({ ok: true, msg: "Conexión correcta con la API." })); },
    listProducts() { return this.req("/products"); },
    saveProduct(p) { return this.req("/products/" + encodeURIComponent(p.sku), { method: "PUT", body: JSON.stringify(p) }); },
    deleteProduct(sku) { return this.req("/products/" + encodeURIComponent(sku), { method: "DELETE" }); },
    listUsers() { return this.req("/users"); },
    deleteUser(email) { return this.req("/users/" + encodeURIComponent(email), { method: "DELETE" }); },
    register(d) { return this.req("/auth/register", { method: "POST", body: JSON.stringify(d) }); },
    login(email, password) { return this.req("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }); },
    adminExists() { return Promise.resolve(true); },
    adminSetup() { throw new Error("La clave de administrador se gestiona en el servidor."); },
    adminLogin(pass) { return this.req("/auth/admin", { method: "POST", body: JSON.stringify({ password: pass }) }).then(r => !!(r && r.ok)); },
    exportAll() { return this.req("/export"); },
    importAll(o) { return this.req("/import", { method: "POST", body: JSON.stringify(o) }); },
    wipe() { throw new Error("No disponible en modo API."); }
  };

  const adapters = { local, remote };
  const cur = () => adapters[cfg.adapter] || local;
  const call = k => (...a) => cur()[k].apply(cur(), a);
  const api = { cfg, adapters, setCfg(c) { Object.assign(cfg, c); wr("cfg", cfg); } };
  ["ping", "listProducts", "saveProduct", "deleteProduct", "listUsers", "deleteUser", "register", "login",
   "adminExists", "adminSetup", "adminLogin", "exportAll", "importAll", "wipe"].forEach(k => { api[k] = call(k); });
  return api;
})();

/* Sesión del cliente (solo datos públicos, nunca la clave) */
const Auth = {
  get() { try { return JSON.parse(localStorage.getItem("pe_user")); } catch (_) { return null; } },
  set(u) { try { u ? localStorage.setItem("pe_user", JSON.stringify(u)) : localStorage.removeItem("pe_user"); } catch (_) {} }
};
