/* Proeléctricos Popayán · registro de usuarios + panel interno oculto (#admin). Solo frontend: todo pasa por DB (js/data.js). */
(function () {
  const BASE = PRODUCTOS.slice();
  const touched = new Set();
  const $q = s => document.querySelector(s);
  const icoUser = "<svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='12' cy='8' r='3.6'/><path d='M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6'/></svg>";

  /* ============ 1. Inventario de la base de datos -> catálogo público ============ */
  async function applyDB() {
    let recs = []; try { recs = (await DB.listProducts()) || []; } catch (_) {}
    touched.forEach(k => delete INVENTARIO[k]); touched.clear();
    const m = new Map(recs.map(r => [String(r.sku).toUpperCase(), r]));
    PRODUCTOS.length = 0;
    BASE.forEach(b => { const r = m.get(b.s); if (r && r.foto) b.foto = r.foto; else delete b.foto; if (!(r && r.activo === false)) PRODUCTOS.push(b); });
    recs.forEach(r => {
      const sku = String(r.sku).toUpperCase();
      if (r.precio != null || r.stock != null) { INVENTARIO[sku] = { precio: r.precio == null ? null : r.precio, stock: r.stock == null ? null : r.stock }; touched.add(sku); }
      if (r.base || BASE.some(b => b.s === sku) || r.activo === false) return;
      const cat = CATEGORIAS.find(c => c.id === r.categoria), sp = r.spec || r.marca || "";
      PRODUCTOS.push({ s: sku, c: r.categoria || "repuestos", ico: cat ? cat.ico : "tools", es: r.nombre, en: r.nombre_en || r.nombre,
        spec: { es: sp, en: sp }, type: r.categoria === "taladro-inal" ? "cordless" : "corded", u: r.url || CONFIG.dewalt, foto: r.foto });
    });
    renderAll();
  }

  /* ============ 2. Cuenta de usuario (registro / ingreso) ============ */
  const A = {
    es: { acct: "Ingresar / Crear cuenta", mine: "Mi cuenta", login: "Ingresar", reg: "Crear cuenta", name: "Nombre completo", mail: "Correo electrónico",
      tel: "Celular / WhatsApp", type: "Tipo de cliente", t1: "Persona", t2: "Taller / técnico", t3: "Empresa", pass: "Contraseña", hint: "Mínimo 8 caracteres",
      consent: "Acepto el tratamiento de mis datos personales según la Ley 1581 de 2012.", send: "Crear mi cuenta", hello: "Hola", out: "Cerrar sesión",
      bad: "Correo o contraseña incorrectos.", exists: "Ese correo ya está registrado.", short: "La contraseña debe tener al menos 8 caracteres.",
      tel_bad: "Escribe un celular de 10 dígitos.", need: "Debes aceptar el tratamiento de datos.", err: "No se pudo completar. Intenta de nuevo.",
      demo: "Modo demo: tu cuenta se guarda solo en este navegador hasta que se conecte la base de datos.", ok: "Tu cuenta quedó creada." },
    en: { acct: "Sign in / Sign up", mine: "My account", login: "Sign in", reg: "Sign up", name: "Full name", mail: "Email",
      tel: "Mobile / WhatsApp", type: "Customer type", t1: "Individual", t2: "Workshop / technician", t3: "Company", pass: "Password", hint: "At least 8 characters",
      consent: "I accept the processing of my personal data (Colombian Law 1581 of 2012).", send: "Create my account", hello: "Hello", out: "Sign out",
      bad: "Wrong email or password.", exists: "That email is already registered.", short: "Password must have at least 8 characters.",
      tel_bad: "Enter a 10-digit mobile number.", need: "You must accept the data processing terms.", err: "Could not complete. Please try again.",
      demo: "Demo mode: your account is stored only in this browser until the database is connected.", ok: "Your account was created." }
  };
  let tab = "login", msg = "";
  const authBody = () => {
    const a = A[lang], u = Auth.get();
    if (u) return `<p class="auth-hello">${a.hello}, <b>${esc(u.nombre)}</b></p>
      <ul class="auth-data"><li>${esc(u.email)}</li><li>${esc(u.telefono)}</li></ul>
      ${msg ? `<p class="auth-ok">${msg}</p>` : ""}
      <p class="adm-note">${lang === "es" ? "Tus favoritos, tu lista de cotización y tus herramientas guardadas se guardan en tu cuenta." : "Your favorites, quote list and saved tools are kept in your account."}</p>
      <div class="cta-row" style="margin-bottom:12px"><button type="button" class="btn ghost sm" id="goFav">${lang === "es" ? "Mis favoritos" : "My favorites"} (${state.fav.length})</button>
      <button type="button" class="btn ghost sm" id="goQuote">${lang === "es" ? "Mi cotización" : "My quote"} (${Object.keys(state.quote).length})</button></div>
      <button type="button" class="btn dark" id="authOut">${a.out}</button>
      <p class="adm-note">${a.demo}</p>`;
    const tabs = `<div class="adm-tabs" role="tablist">${["login", "reg"].map(k => `<button type="button" class="chip" role="tab" aria-selected="${tab === k}" data-atab="${k}">${a[k]}</button>`).join("")}</div>`;
    const f = (id, label, attrs) => `<div class="field"><label for="a_${id}">${label}</label><input id="a_${id}" name="${id}" ${attrs}></div>`;
    return tabs + (tab === "login"
      ? `<form id="authForm" class="adm-form">${f("email", a.mail, 'type="email" required autocomplete="email"')}${f("password", a.pass, 'type="password" required autocomplete="current-password"')}
         <p class="err-msg" id="authErr" role="alert"></p><button class="btn dark" type="submit">${a.login}</button></form>`
      : `<form id="authForm" class="adm-form">${f("nombre", a.name, 'required maxlength="80" autocomplete="name"')}${f("email", a.mail, 'type="email" required autocomplete="email"')}
         ${f("telefono", a.tel, 'type="tel" inputmode="numeric" required autocomplete="tel"')}
         <div class="field"><label for="a_tipo">${a.type}</label><select id="a_tipo" name="tipo"><option value="persona">${a.t1}</option><option value="taller">${a.t2}</option><option value="empresa">${a.t3}</option></select></div>
         ${f("password", a.pass + " (" + a.hint + ")", 'type="password" required minlength="8" autocomplete="new-password"')}
         <label class="adm-check"><input type="checkbox" name="consent"> <span>${a.consent}</span></label>
         <p class="err-msg" id="authErr" role="alert"></p><button class="btn dark" type="submit">${a.send}</button></form>
         <p class="adm-note">${a.demo}</p>`);
  };
  function drawAuth() { $("authTitle").textContent = A[lang].mine; $("authBody").innerHTML = authBody(); }
  function openAuth() { msg = ""; drawAuth(); $("authDlg").showModal(); }
  function updateAcct() {
    const u = Auth.get(), b = $("userBtn"), d = $("drawerAcctTxt");
    if (b) { b.classList.toggle("on", !!u); b.innerHTML = u ? esc(u.nombre.trim().charAt(0).toUpperCase()) : icoUser; b.setAttribute("aria-label", A[lang].mine); }
    if (d) d.textContent = u ? u.nombre.split(" ")[0] : A[lang].acct;
    const y = $("footYear"); if (y) y.textContent = new Date().getFullYear();
  }
  $("userBtn").addEventListener("click", openAuth);
  $("drawerAcct").addEventListener("click", () => { $("drawerClose").click(); setTimeout(openAuth, 200); });
  $("authBody").addEventListener("click", e => {
    const t = e.target.closest("[data-atab]");
    if (t) { tab = t.dataset.atab; drawAuth(); }
    if (e.target.closest("#authOut")) { Auth.set(null); clearPersonal(); prefill(true); msg = ""; updateAcct(); drawAuth(); }
    if (e.target.closest("#goFav")) { $("authDlg").close(); state.cat = "fav"; location.hash = "#catalogo"; renderCatalog(); }
    if (e.target.closest("#goQuote")) { $("authDlg").close(); renderQuoteModal(); $("quoteDlg").showModal(); }
  });
  $("authBody").addEventListener("submit", async e => {
    e.preventDefault();
    const a = A[lang], f = e.target.elements, er = $("authErr"); er.textContent = "";
    try {
      let u;
      if (tab === "login") u = await DB.login(f.email.value, f.password.value);
      else {
        if (f.password.value.length < 8) return er.textContent = a.short;
        if (!/^\d{10}$/.test(f.telefono.value.replace(/\D/g, ""))) return er.textContent = a.tel_bad;
        if (!f.consent.checked) return er.textContent = a.need;
        u = await DB.register({ nombre: f.nombre.value, email: f.email.value, telefono: f.telefono.value.replace(/\D/g, ""), tipo: f.tipo.value, password: f.password.value });
        msg = a.ok;
      }
      Auth.set(u); udLoad(); prefill(); updateAcct(); drawAuth();
    } catch (x) { er.textContent = x.message === "exists" ? a.exists : x.message === "bad" ? a.bad : a.err; }
  });

  /* ============ 3. Panel interno (#admin) ============ */
  const root = () => $("adminRoot");
  const ST = { tab: "inv", q: "", rows: [], editing: null };
  const isAdm = () => { try { return sessionStorage.getItem("pe_admin") === "1"; } catch (_) { return false; } };
  const num = v => { v = String(v == null ? "" : v).replace(/[^\d]/g, ""); return v === "" ? null : +v; };
  const csvEsc = v => { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  function download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/csv;charset=utf-8" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const stamp = () => new Date().toISOString().slice(0, 10);

  async function renderAdmin() { if (!isAdm()) return gate(); await loadRows(); panel(); }

  async function gate() {
    let exists = true; try { exists = await DB.adminExists(); } catch (_) {}
    root().innerHTML = `<form class="form-box adm-gate" id="admGate">
      <h2>Acceso interno</h2>
      <p class="adm-note">${exists ? "Ingresa la clave de administrador para gestionar el inventario." : "Primera vez: crea la clave de administrador (mínimo 8 caracteres)."}</p>
      <div class="field"><label for="admPass">Clave</label><input id="admPass" type="password" required minlength="8" autocomplete="${exists ? "current-password" : "new-password"}"></div>
      ${exists ? "" : '<div class="field"><label for="admPass2">Repetir clave</label><input id="admPass2" type="password" required minlength="8" autocomplete="new-password"></div>'}
      <p class="err-msg" id="admErr" role="alert"></p>
      <button class="btn dark" type="submit">Entrar</button>
      <p class="adm-note"><b>Importante:</b> en modo demo esta clave solo protege la pantalla en este navegador. Al conectar la base de datos, el acceso debe validarse en el servidor.</p>
    </form>`;
    $("admGate").onsubmit = async e => {
      e.preventDefault(); const p = $("admPass").value, er = $("admErr"); er.textContent = "";
      try {
        if (!exists) { if (p.length < 8) return er.textContent = "Mínimo 8 caracteres."; if (p !== $("admPass2").value) return er.textContent = "Las claves no coinciden."; await DB.adminSetup(p); }
        if (!(await DB.adminLogin(p))) return er.textContent = "Clave incorrecta.";
        sessionStorage.setItem("pe_admin", "1"); renderAdmin();
      } catch (x) { er.textContent = x.message || "No se pudo validar."; }
    };
  }

  async function loadRows() {
    let recs = []; try { recs = (await DB.listProducts()) || []; } catch (_) {}
    const m = new Map(recs.map(r => [String(r.sku).toUpperCase(), r]));
    const rows = BASE.map(b => {
      const r = m.get(b.s) || {}, inv = INVENTARIO[b.s] || {};
      return { sku: b.s, nombre: b.es, nombre_en: b.en, categoria: b.c, marca: "DEWALT", spec: b.spec ? b.spec.es : "", url: b.u,
        precio: r.precio != null ? r.precio : (inv.precio == null ? null : inv.precio), stock: r.stock != null ? r.stock : (inv.stock == null ? null : inv.stock),
        activo: r.activo !== false, base: true, modificado: !!m.get(b.s), foto: r.foto };
    });
    recs.filter(r => !BASE.some(b => b.s === String(r.sku).toUpperCase())).forEach(r => rows.push(Object.assign({ base: false, activo: true }, r)));
    ST.rows = rows;
  }

  const TABS = [["inv", "Inventario"], ["usr", "Usuarios"], ["db", "Base de datos"], ["sql", "Esquema"]];
  function panel() {
    root().innerHTML = `<div class="sec-head adm-head"><h2>Panel interno</h2>
      <span class="adm-mode">${DB.cfg.adapter === "local" ? "Modo local (demo)" : "API REST"}</span>
      <button type="button" class="btn ghost sm" data-act="logout">Salir</button></div>
      <div class="adm-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" class="chip" role="tab" aria-selected="${ST.tab === k}" data-tab="${k}">${l}</button>`).join("")}</div>
      <div id="admBody"></div>`;
    ({ inv: tabInv, usr: tabUsr, db: tabDb, sql: tabSql })[ST.tab]();
  }

  /* ---- Inventario ---- */
  function tabInv() {
    $("admBody").innerHTML = `<div class="adm-bar">
        <input class="search-input" id="admQ" type="search" placeholder="Buscar referencia o nombre" value="${esc(ST.q)}">
        <button type="button" class="btn dark sm" data-act="new">Nuevo producto</button>
        <label class="btn ghost sm" for="admCsv">Importar CSV</label><input type="file" id="admCsv" accept=".csv,text/csv" hidden>
        <button type="button" class="btn ghost sm" data-act="exp-inv">Exportar CSV</button></div>
      <p class="adm-note" id="admCount"></p>
      <div class="table-wrap"><table class="adm-table"><thead><tr><th>Referencia</th><th>Nombre</th><th>Precio</th><th>Stock</th><th>Estado</th><th></th></tr></thead><tbody id="admRows"></tbody></table></div>
      <p class="adm-note">Importar CSV: columnas <code>referencia,nombre,categoria,marca,precio,stock</code>. Si la referencia ya existe en el catálogo base, solo se actualizan precio y stock.</p>`;
    $("admQ").oninput = e => { ST.q = e.target.value; drawInv(); };
    $("admCsv").onchange = importCsv;
    drawInv();
  }
  function drawInv() {
    const q = ST.q.trim().toLowerCase();
    const list = ST.rows.filter(r => !q || (r.sku + " " + r.nombre).toLowerCase().includes(q));
    const custom = ST.rows.filter(r => !r.base).length, mod = ST.rows.filter(r => r.base && r.modificado).length;
    $("admCount").textContent = `${list.length} de ${ST.rows.length} productos · ${custom} propios · ${mod} base con cambios`;
    $("admRows").innerHTML = list.slice(0, 300).map(r => `<tr>
      <td><b>${esc(r.sku)}</b>${r.base ? ' <span class="adm-badge">base</span>' : ""}</td><td>${r.foto ? '<img class="adm-thumb" alt="" src="' + r.foto + '"> ' : ""}${esc(r.nombre)}</td>
      <td>${r.precio == null ? "—" : money(r.precio)}</td><td>${r.stock == null ? "—" : r.stock}</td>
      <td><span class="adm-badge ${r.activo ? "ok" : "off"}">${r.activo ? "Visible" : "Oculto"}</span></td>
      <td class="adm-act"><button type="button" class="btn sm ghost" data-act="edit" data-sku="${esc(r.sku)}">Editar</button>
      <button type="button" class="btn sm ghost" data-act="del" data-sku="${esc(r.sku)}">${r.base ? "Restablecer" : "Eliminar"}</button></td></tr>`).join("")
      || '<tr><td colspan="6" style="text-align:center;padding:18px">Sin resultados</td></tr>';
  }
  function openProd(row) {
    ST.editing = row ? row.sku : null;
    const f = $("prodForm").elements, sel = f.categoria;
    sel.innerHTML = CATEGORIAS.map(c => `<option value="${c.id}">${esc(c.es)}</option>`).join("");
    const r = row || { sku: "", nombre: "", nombre_en: "", categoria: "repuestos", marca: "DEWALT", spec: "", precio: null, stock: null, url: "", activo: true, base: false };
    f.sku.value = r.sku; f.nombre.value = r.nombre || ""; f.nombre_en.value = r.nombre_en || ""; sel.value = r.categoria || "repuestos";
    f.marca.value = r.marca || ""; f.spec.value = r.spec || ""; f.precio.value = r.precio == null ? "" : r.precio; f.stock.value = r.stock == null ? "" : r.stock;
    f.url.value = r.url || ""; f.activo.checked = r.activo !== false; ST.foto = r.foto || null; drawFoto();
    ["sku", "nombre", "nombre_en", "categoria", "marca", "spec", "url"].forEach(k => { f[k].disabled = !!r.base || (k === "sku" && !!row); });
    $("prodTitle").textContent = row ? "Editar producto" : "Nuevo producto";
    $("prodNote").textContent = r.base ? "Producto del catálogo base: aquí solo puedes cambiar precio, stock y visibilidad." : "";
    $("prodErr").textContent = ""; $("prodDlg").showModal();
  }
  $("prodForm").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target.elements, er = $("prodErr"); er.textContent = "";
    const sku = (ST.editing || f.sku.value).trim().toUpperCase();
    if (!sku) return er.textContent = "Escribe la referencia.";
    if (!ST.editing && ST.rows.some(r => r.sku === sku)) return er.textContent = "Ya existe esa referencia.";
    const isBase = BASE.some(b => b.s === sku);
    const rec = isBase ? { sku, base: true, precio: num(f.precio.value), stock: num(f.stock.value), activo: f.activo.checked }
      : { sku, base: false, nombre: f.nombre.value.trim(), nombre_en: f.nombre_en.value.trim(), categoria: f.categoria.value, marca: f.marca.value.trim(),
          spec: f.spec.value.trim(), precio: num(f.precio.value), stock: num(f.stock.value), url: f.url.value.trim(), activo: f.activo.checked };
    rec.foto = ST.foto || null;
    if (!isBase && !rec.nombre) return er.textContent = "Escribe el nombre.";
    try { await DB.saveProduct(rec); $("prodDlg").close(); await applyDB(); await loadRows(); drawInv(); }
    catch (x) { er.textContent = x.message || "No se pudo guardar."; }
  });
  async function importCsv(e) {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const rows = parseCSV(await file.text()); if (rows.length < 2) return alert("El archivo no tiene filas.");
    const h = rows[0].map(x => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
    const ix = n => h.findIndex(x => n.includes(x));
    const c = { sku: ix(["referencia", "sku"]), nombre: ix(["nombre"]), cat: ix(["categoria"]), marca: ix(["marca"]), precio: ix(["precio"]), stock: ix(["stock"]) };
    if (c.sku < 0) return alert("Falta la columna 'referencia'.");
    let n = 0;
    for (const r of rows.slice(1)) {
      const sku = (r[c.sku] || "").toUpperCase(); if (!sku) continue;
      const g = k => (c[k] >= 0 ? r[c[k]] : "");
      const isBase = BASE.some(b => b.s === sku);
      const rec = isBase ? { sku, base: true, precio: num(g("precio")), stock: num(g("stock")), activo: true }
        : { sku, base: false, nombre: g("nombre") || sku, categoria: CATEGORIAS.some(x => x.id === g("cat")) ? g("cat") : "repuestos", marca: g("marca") || "DEWALT", precio: num(g("precio")), stock: num(g("stock")), activo: true };
      try { await DB.saveProduct(rec); n++; } catch (_) {}
    }
    e.target.value = ""; await applyDB(); await loadRows(); drawInv(); alert(n + " referencias procesadas.");
  }

  /* ---- Foto del producto (se reduce y se guarda como imagen incrustada) ---- */
  function drawFoto() { $("fotoPrev").style.backgroundImage = ST.foto ? "url(" + ST.foto + ")" : "none"; $("fotoDel").hidden = !ST.foto; }
  function compress(file, max) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let d = c.toDataURL("image/webp", 0.8); if (d.indexOf("data:image/webp") !== 0) d = c.toDataURL("image/jpeg", 0.8); res(d);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("No se pudo leer la imagen")); };
      img.src = url;
    });
  }
  $("p_foto").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { ST.foto = await compress(f, 480); drawFoto(); } catch (x) { $("prodErr").textContent = x.message; }
    e.target.value = "";
  });
  $("fotoDel").addEventListener("click", () => { ST.foto = null; drawFoto(); });

  /* ---- Usuarios ---- */
  async function tabUsr() {
    let us = []; try { us = (await DB.listUsers()) || []; } catch (x) { $("admBody").innerHTML = `<p class="err-msg">${esc(x.message)}</p>`; return; }
    ST.users = us;
    $("admBody").innerHTML = `<div class="adm-bar"><span class="adm-note" style="margin:0">${us.length} usuarios registrados</span>
      <button type="button" class="btn ghost sm" data-act="exp-usr">Exportar CSV</button></div>
      <div class="table-wrap"><table class="adm-table"><thead><tr><th>Nombre</th><th>Correo</th><th>Celular</th><th>Tipo</th><th>Registro</th><th></th></tr></thead><tbody>
      ${us.map(u => `<tr><td>${esc(u.nombre)}</td><td>${esc(u.email)}</td><td>${esc(u.telefono)}</td><td>${esc(u.tipo)}</td><td>${esc((u.creado || "").slice(0, 10))}</td>
      <td class="adm-act"><button type="button" class="btn sm ghost" data-act="del-usr" data-email="${esc(u.email)}">Eliminar</button></td></tr>`).join("") || '<tr><td colspan="6" style="text-align:center;padding:18px">Aún no hay usuarios.</td></tr>'}
      </tbody></table></div><p class="adm-note">Las contraseñas nunca se muestran ni se exportan.</p>`;
  }

  /* ---- Base de datos ---- */
  function tabDb() {
    const c = DB.cfg;
    $("admBody").innerHTML = `<form class="form-box adm-form" id="dbForm"><h3>Conexión</h3>
      <div class="field"><label for="dbAd">Origen de datos</label><select id="dbAd"><option value="local">${DB.adapters.local.label}</option><option value="remote">${DB.adapters.remote.label}</option></select></div>
      <div class="field"><label for="dbUrl">URL de la API</label><input id="dbUrl" type="url" placeholder="https://api.tudominio.com" value="${esc(c.apiUrl)}"></div>
      <div class="field"><label for="dbKey">Llave pública / token (opcional)</label><input id="dbKey" type="text" autocomplete="off" value="${esc(c.apiKey)}"></div>
      <p class="adm-note">No pegues llaves secretas aquí: este sitio es público. Usa un servidor intermedio o llaves públicas con reglas de acceso.</p>
      <p id="dbStatus" role="status" class="adm-note"></p>
      <div class="cta-row"><button class="btn dark" type="submit">Guardar</button><button type="button" class="btn ghost" data-act="ping">Probar conexión</button></div></form>
      <div class="form-box adm-form" style="margin-top:14px"><h3>Respaldo</h3>
      <div class="cta-row"><button type="button" class="btn ghost" data-act="exp-json">Exportar respaldo (JSON)</button>
      <label class="btn ghost" for="dbImp">Importar respaldo</label><input type="file" id="dbImp" accept="application/json,.json" hidden>
      <button type="button" class="btn ghost" data-act="wipe">Borrar datos locales</button></div></div>`;
    $("dbAd").value = c.adapter;
    $("dbForm").onsubmit = async e => {
      e.preventDefault(); DB.setCfg({ adapter: $("dbAd").value, apiUrl: $("dbUrl").value.trim(), apiKey: $("dbKey").value.trim() });
      $("dbStatus").textContent = "Configuración guardada."; await applyDB(); await loadRows();
    };
    $("dbImp").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { await DB.importAll(JSON.parse(await f.text())); await applyDB(); await loadRows(); $("dbStatus").textContent = "Respaldo importado."; }
      catch (x) { $("dbStatus").textContent = "No se pudo importar: " + x.message; }
    };
  }

  /* ---- Esquema sugerido ---- */
  const SQL = `-- Esquema sugerido (PostgreSQL). Adáptalo al motor que elijan.
create table productos (
  sku         text primary key,
  nombre      text not null,
  nombre_en   text,
  categoria   text not null,
  marca       text default 'DEWALT',
  spec        text,
  precio      integer,
  stock       integer,
  url         text,
  activo      boolean default true,
  actualizado timestamptz default now()
);

create table usuarios (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null,
  email          text unique not null,
  telefono       text,
  tipo           text check (tipo in ('persona','taller','empresa')),
  consentimiento boolean not null default false,
  creado         timestamptz default now()
);

create table garantias (
  caso        text primary key,
  estado      text,
  actualizado date,
  nota        text
);

-- Endpoints que espera el adaptador "remote" (js/data.js):
-- GET /health | GET /products | PUT,DELETE /products/:sku
-- GET /users | DELETE /users/:email
-- POST /auth/register | POST /auth/login | POST /auth/admin
-- GET /export | POST /import`;
  function tabSql() {
    $("admBody").innerHTML = `<div class="adm-bar"><button type="button" class="btn dark sm" data-act="copy-sql">Copiar</button></div><pre class="adm-sql" id="admSql">${esc(SQL)}</pre>`;
  }

  /* ---- Eventos del panel ---- */
  document.addEventListener("click", async e => {
    const r = root(); if (!r || !r.contains(e.target)) return;
    const t = e.target.closest("[data-tab]"); if (t) { ST.tab = t.dataset.tab; return panel(); }
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, sku = b.dataset.sku;
    if (act === "logout") { sessionStorage.removeItem("pe_admin"); return renderAdmin(); }
    if (act === "new") return openProd(null);
    if (act === "edit") return openProd(ST.rows.find(x => x.sku === sku));
    if (act === "del") {
      const row = ST.rows.find(x => x.sku === sku);
      if (!confirm(row.base ? "¿Restablecer precio, stock y visibilidad de " + sku + "?" : "¿Eliminar " + sku + "?")) return;
      try { await DB.deleteProduct(sku); await applyDB(); await loadRows(); drawInv(); } catch (x) { alert(x.message); }
    }
    if (act === "exp-inv") download("inventario-" + stamp() + ".csv", ["referencia,nombre,categoria,marca,precio,stock,visible"].concat(ST.rows.map(x => [x.sku, x.nombre, x.categoria, x.marca, x.precio, x.stock, x.activo ? "si" : "no"].map(csvEsc).join(","))).join("\n"));
    if (act === "exp-usr") download("usuarios-" + stamp() + ".csv", ["nombre,correo,celular,tipo,registro"].concat((ST.users || []).map(u => [u.nombre, u.email, u.telefono, u.tipo, (u.creado || "").slice(0, 10)].map(csvEsc).join(","))).join("\n"));
    if (act === "del-usr") { if (confirm("¿Eliminar a " + b.dataset.email + "?")) { try { await DB.deleteUser(b.dataset.email); tabUsr(); } catch (x) { alert(x.message); } } }
    if (act === "ping") { const s = $("dbStatus"); s.textContent = "Probando…"; try { s.textContent = (await DB.ping()).msg; } catch (x) { s.textContent = "Sin conexión: " + x.message; } }
    if (act === "exp-json") { try { download("respaldo-" + stamp() + ".json", JSON.stringify(await DB.exportAll(), null, 2), "application/json"); } catch (x) { alert(x.message); } }
    if (act === "wipe") { if (confirm("Se borrarán productos, usuarios y la clave de administrador guardados en este navegador. ¿Continuar?")) { try { await DB.adapters.local.wipe(); sessionStorage.removeItem("pe_admin"); Auth.set(null); updateAcct(); await applyDB(); renderAdmin(); } catch (x) { alert(x.message); } } }
    if (act === "copy-sql") { try { await navigator.clipboard.writeText(SQL); b.textContent = "Copiado"; } catch (_) { b.textContent = "Selecciona y copia"; } }
  });

  /* ---- Acceso oculto: #admin, el símbolo © del pie, o 5 toques al logo del pie ---- */
  let taps = 0, tt;
  document.addEventListener("click", e => {
    if (!e.target.closest(".foot-logo")) return;
    taps++; clearTimeout(tt); tt = setTimeout(() => { taps = 0; }, 1800);
    if (taps >= 5) { taps = 0; location.hash = "#admin"; }
  });
  const onAdmin = () => { if (location.hash.split("/")[0] === "#admin") renderAdmin(); };
  window.addEventListener("hashchange", onAdmin);

  /* ============ 4. Datos personales ligados a la cuenta ============ */
  const udKey = () => { const u = Auth.get(); return u ? "pe_ud_" + u.email : null; };
  function udSave() {
    const k = udKey(); if (!k) return;
    try { localStorage.setItem(k, JSON.stringify({ quote: state.quote, fav: state.fav, garage: state.garage })); } catch (_) {}
  }
  function udLoad() {
    const k = udKey(); if (!k) return;
    try {
      const d = JSON.parse(localStorage.getItem(k) || "null");
      if (d) {
        Object.keys(d.quote || {}).forEach(s => { state.quote[s] = Math.max(state.quote[s] || 0, d.quote[s]); });
        state.fav = Array.from(new Set((d.fav || []).concat(state.fav)));
        (d.garage || []).forEach(g => { if (!state.garage.some(x => x.s === g.s && x.m === g.m)) state.garage.push(g); });
        state.garage = state.garage.slice(-6);
      }
      saveQuote(); saveFav(); saveGarage(); udSave(); renderAll();
    } catch (_) {}
  }
  function clearPersonal() { state.quote = {}; state.fav = []; state.garage = []; saveQuote(); saveFav(); saveGarage(); if (state.cat === "fav") state.cat = "all"; renderAll(); }
  function prefill(clear) {
    const u = Auth.get();
    ["repForm", "warForm", "conForm"].forEach(id => {
      const f = $(id); if (!f) return; const n = f.elements.name, ph = f.elements.phone;
      if (u) { if (n && !n.value) n.value = u.nombre; if (ph && !ph.value) ph.value = u.telefono; }
      else if (clear) { if (n) n.value = ""; if (ph) ph.value = ""; }
    });
  }
  const _sq = saveQuote, _sg = saveGarage, _sf = saveFav;
  saveQuote = function () { _sq(); udSave(); };
  saveGarage = function () { _sg(); udSave(); };
  saveFav = function () { _sf(); udSave(); };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-fav]"); if (!b) return;
    const s = b.dataset.fav, i = state.fav.indexOf(s);
    if (i >= 0) state.fav.splice(i, 1); else state.fav.push(s);
    saveFav(); if (state.cat === "fav" && !state.fav.length) state.cat = "all";
    renderCatalog();
  });

  const _render = renderAll;
  renderAll = function () { _render(); updateAcct(); };
  if (Auth.get()) udLoad();
  prefill(); updateAcct(); onAdmin(); applyDB();
  if (CONFIG.csvInventario) setTimeout(applyDB, 2500);
})();
