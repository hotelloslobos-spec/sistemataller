/* Taller Control — app de una sola página, sin frameworks */
(() => {
  const { esc, money, fdate, addDays, kmf } = OT;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = $("#root");
  const today = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  };
  const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const parseMoney = (v) => {
    let t = String(v ?? "").replace(/[^\d.,-]/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
    const n = Number(t);
    return Number.isFinite(n) ? n : 0;
  };
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const S = { token: localStorage.getItem("tc_token"), user: null, data: null, view: "inicio", q: "", tab: "avisar" };

  // ---------- API ----------
  async function api(path, opts = {}) {
    const res = await fetch("/api/" + path, {
      method: opts.method || "GET",
      headers: { "content-type": "application/json", ...(S.token ? { authorization: "Bearer " + S.token } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch {}
    if (res.status === 401 && S.token && path !== "login") { logout(); throw new Error(data.error || "Sesión vencida"); }
    if (!res.ok) throw new Error(data.error || "Error " + res.status);
    return data;
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }
  async function busy(btn, fn) {
    const txt = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.innerHTML = "Procesando…"; }
    try { return await fn(); }
    catch (e) { toast("⚠️ " + e.message); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = txt; } }
  }

  // ---------- Iconos ----------
  const I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.45 9.43m8.03-17.46A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.8.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.62l6.02-1.58a11.33 11.33 0 0 0 5.42 1.38h.01c6.25 0 11.34-5.09 11.35-11.35 0-3.03-1.18-5.88-3.32-8.03"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 21v-6h6v6"/></svg>',
  };

  // ---------- Helpers de negocio ----------
  const fullName = (c) => [c.nombre, c.apellido].filter(Boolean).join(" ");
  const initials = (c) => ((c.nombre || "")[0] || "") + ((c.apellido || "")[0] || "");
  const clientById = (id) => S.data.clients.find((c) => c.id === id) || {};
  const ordersOf = (id) => S.data.orders.filter((o) => o.clienteId === id).sort((a, b) => (b.fecha + b.createdAt).localeCompare(a.fecha + a.createdAt));

  function clientStatus(c) {
    const last = ordersOf(c.id)[0];
    if (!last) return { kind: "none", last: null };
    const due = addDays(last.fecha, last.diasAviso || S.data.config.diasAvisoDefault || 90);
    const left = daysBetween(today(), due);
    const since = daysBetween(last.fecha, today());
    if (c.avisadoAt) return { kind: "avisado", last, due, left, since };
    if (left <= 0) return { kind: "late", last, due, left, since };
    if (left <= 7) return { kind: "soon", last, due, left, since };
    return { kind: "ok", last, due, left, since };
  }
  function badge(st) {
    if (st.kind === "late") return `<span class="badge b-red">Vencido hace ${-st.left} d</span>`;
    if (st.kind === "soon") return `<span class="badge b-amb">Vence en ${st.left} d</span>`;
    if (st.kind === "avisado") return `<span class="badge b-gry">Avisado</span>`;
    if (st.kind === "ok") return `<span class="badge b-grn">Al día · ${st.left} d</span>`;
    return `<span class="badge b-gry">Sin services</span>`;
  }

  function waNumber(tel) {
    let d = String(tel || "").replace(/\D/g, "");
    const pre = String(S.data?.config?.prefijoWhatsapp || "549").replace(/\D/g, "");
    if (!d) return "";
    d = d.replace(/^00/, "");
    if (pre && d.startsWith(pre)) return d;
    if (pre === "549" && d.startsWith("54")) return "549" + d.slice(2).replace(/^9/, "");
    d = d.replace(/^0/, "");
    return pre + d;
  }
  function fillTpl(tpl, c, extra = {}) {
    const vars = {
      nombre: c.nombre || "", apellido: c.apellido || "", vehiculo: c.vehiculo || "vehículo",
      patente: c.patente || "", taller: S.data.config.nombre || "", link: "", ...extra,
    };
    return String(tpl || "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  }
  // WhatsApp: Web (navegador) o Escritorio (app instalada). Se recuerda por computadora.
  const waMode = () => (isMobile ? "app" : localStorage.getItem("tc_wa"));
  const waLabel = () => ({ web: "WhatsApp Web", app: "WhatsApp Escritorio" }[waMode()] || "Elegir WhatsApp");
  function chooseWhatsApp(then) {
    modal({
      title: "¿Qué WhatsApp usás en esta computadora?",
      body: `<p class="hint" style="margin-top:0">El sistema va a abrir siempre el que elijas. Lo podés cambiar después desde el menú.</p>
        <div class="row">
          <button class="btn" data-m="web" style="padding:18px;flex-direction:column;gap:4px">🌐 <b>WhatsApp Web</b><span class="muted">En el navegador</span></button>
          <button class="btn" data-m="app" style="padding:18px;flex-direction:column;gap:4px">💻 <b>WhatsApp Escritorio</b><span class="muted">La aplicación instalada</span></button>
        </div>`,
      onMount: (el, close) => $$("[data-m]", el).forEach((b) => (b.onclick = () => {
        localStorage.setItem("tc_wa", b.dataset.m);
        close();
        const lbl = $("#wamode"); if (lbl) lbl.textContent = waLabel();
        then && then();
      })),
    });
  }
  function openWhatsApp(tel, text) {
    const n = waNumber(tel);
    if (!n) { toast("⚠️ El cliente no tiene teléfono cargado"); return false; }
    if (!waMode()) { chooseWhatsApp(() => openWhatsApp(tel, text)); return true; }
    const t = encodeURIComponent(text);
    if (isMobile) window.open(`https://wa.me/${n}?text=${t}`, "_blank");
    else if (waMode() === "app") location.href = `whatsapp://send?phone=${n}&text=${t}`;
    else window.open(`https://web.whatsapp.com/send?phone=${n}&text=${t}`, "whatsapp_web");
    return true;
  }

  // ---------- Modales ----------
  function modal({ title, body, foot = "", wide = false, onMount }) {
    const bg = document.createElement("div");
    bg.className = "modal-bg";
    bg.innerHTML = `<div class="modal ${wide ? "wide" : ""}"><div class="modal-h"><h3>${title}</h3><button class="btn ghost sm" data-close>✕</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ""}</div>`;
    const close = () => bg.remove();
    bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
    bg.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    document.body.appendChild(bg);
    onMount && onMount(bg, close);
    return { el: bg, close };
  }
  function confirmBox(text, okLabel = "Eliminar") {
    return new Promise((res) => {
      modal({
        title: "Confirmar",
        body: `<p style="margin:0">${text}</p>`,
        foot: `<button class="btn" data-close>Cancelar</button><button class="btn pri" id="ok">${okLabel}</button>`,
        onMount: (el, close) => { $("#ok", el).onclick = () => { close(); res(true); }; },
      });
    });
  }

  // ---------- Auth ----------
  function logout() {
    localStorage.removeItem("tc_token");
    S.token = null; S.user = null; S.data = null;
    $$(".modal-bg").forEach((m) => m.remove());
    renderLogin();
  }

  function authShell(inner) {
    root.innerHTML = `
    <div class="auth">
      <div class="auth-art">
        <div class="logo-mark"><b>TC</b> Taller Control</div>
        <div style="position:relative;z-index:1">
          <h1>Tus clientes, sus services y los avisos, en un solo lugar.</h1>
          <p>Registrá cada cambio de aceite, generá la orden de trabajo en PDF y avisale al cliente por WhatsApp cuando le toca volver.</p>
          <div class="auth-feats">
            <div><i>🔔</i> Alertas automáticas a los 60, 90 o los días que elijas</div>
            <div><i>📄</i> Orden de trabajo lista para enviar</div>
            <div><i>💬</i> Envío por WhatsApp con un clic</div>
          </div>
        </div>
        <div style="color:#64748b;font-size:13px;position:relative;z-index:1">© ${new Date().getFullYear()} Taller Control</div>
      </div>
      <div class="auth-form"><div class="auth-card">${inner}</div></div>
    </div>`;
  }

  function renderLogin() {
    authShell(`
      <h2>Ingresar</h2><p class="lead">Accedé con el usuario de tu taller.</p>
      <div id="m"></div>
      <form id="f">
        <label class="f"><span>Usuario</span><input class="in" name="username" autocomplete="username" autocapitalize="none" required></label>
        <label class="f"><span>Contraseña</span><input class="in" type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn pri block" style="padding:13px">Ingresar</button>
      </form>`);
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const btn = $("button", e.target);
      btn.disabled = true; btn.textContent = "Ingresando…";
      try {
        const r = await api("login", { method: "POST", body: fd });
        S.token = r.token; S.user = r.user; localStorage.setItem("tc_token", r.token);
        await boot();
      } catch (er) {
        $("#m").innerHTML = `<div class="msg err">${esc(er.message)}</div>`;
        btn.disabled = false; btn.textContent = "Ingresar";
      }
    };
  }

  function renderSetup() {
    authShell(`
      <h2>Primer inicio</h2><p class="lead">Creá la cuenta de <b>administrador</b>. Con ella vas a dar de alta a cada taller o lubricentro.</p>
      <div id="m"></div>
      <form id="f">
        <label class="f"><span>Usuario administrador</span><input class="in" name="username" autocapitalize="none" required placeholder="ej: admin"></label>
        <label class="f"><span>Contraseña (mín. 6)</span><input class="in" type="password" name="password" required minlength="6"></label>
        <button class="btn pri block" style="padding:13px">Crear administrador</button>
      </form>`);
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = await api("setup", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
        S.token = r.token; S.user = r.user; localStorage.setItem("tc_token", r.token);
        await boot();
      } catch (er) { $("#m").innerHTML = `<div class="msg err">${esc(er.message)}</div>`; }
    };
  }

  // ---------- Shell de la app ----------
  function shell() {
    const isAdmin = S.user.role === "admin";
    const c = S.data?.config || {};
    const nAlert = isAdmin ? 0 : S.data.clients.filter((x) => clientStatus(x).kind === "late").length;
    const nav = isAdmin
      ? [["talleres", I.shop, "Talleres"], ["cuenta", I.gear, "Mi cuenta"]]
      : [["inicio", I.home, "Inicio"], ["alertas", I.bell, "Alertas"], ["clientes", I.users, "Clientes"], ["ordenes", I.doc, "Órdenes"], ["config", I.gear, "Ajustes"]];
    root.innerHTML = `
      <div class="app">
        <aside class="side">
          <div class="logo-mark">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : "<b>TC</b>"}<span>${esc(isAdmin ? "Administración" : c.nombre)}</span></div>
          ${nav.map(([k, ic, t]) => `<button class="nav ${S.view === k ? "on" : ""}" data-nav="${k}">${ic}<span>${t}</span>${k === "alertas" && nAlert ? `<span class="cnt">${nAlert}</span>` : ""}</button>`).join("")}
          <div class="bottom">
            <div class="who lbl">Conectado como <b>${esc(S.user.username)}</b></div>
            ${isAdmin || isMobile ? "" : `<button class="nav" data-wamode title="Cambiar qué WhatsApp se abre">${I.wa}<span id="wamode">${waLabel()}</span></button>`}
            <button class="nav" data-logout>${I.out}<span>Salir</span></button>
          </div>
        </aside>
        <main id="main"></main>
      </div>`;
    $$("[data-nav]").forEach((b) => (b.onclick = () => { S.view = b.dataset.nav; S.q = ""; render(); }));
    $("[data-logout]").onclick = logout;
    if ($("[data-wamode]")) $("[data-wamode]").onclick = () => chooseWhatsApp();
  }

  function render() {
    shell();
    const m = $("#main");
    const v = { inicio: vInicio, alertas: vAlertas, clientes: vClientes, ordenes: vOrdenes, config: vConfig, talleres: vTalleres, cuenta: vCuenta }[S.view];
    (v || vInicio)(m);
    window.scrollTo(0, 0);
  }
  async function reload() { S.data = await api("data"); }

  // ---------- Vistas taller ----------
  function vInicio(m) {
    const st = S.data.clients.map((c) => ({ c, st: clientStatus(c) }));
    const late = st.filter((x) => x.st.kind === "late");
    const soon = st.filter((x) => x.st.kind === "soon");
    const mes = today().slice(0, 7);
    const ordMes = S.data.orders.filter((o) => o.fecha.startsWith(mes));
    const recent = [...S.data.orders].sort((a, b) => (b.fecha + b.createdAt).localeCompare(a.fecha + a.createdAt)).slice(0, 6);
    m.innerHTML = `
      <div class="top"><div><h1>Hola 👋</h1><div class="sub">${new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="nc">${I.plus} Cliente</button><button class="btn pri" id="no">${I.plus} Nueva orden</button></div></div>
      <div class="stats">
        <div class="card stat red"><div class="ic">${I.bell}</div><div class="k">Para avisar hoy</div><div class="v">${late.length}</div></div>
        <div class="card stat amb"><div class="ic">⏳</div><div class="k">Vencen en 7 días</div><div class="v">${soon.length}</div></div>
        <div class="card stat"><div class="ic">${I.users}</div><div class="k">Clientes</div><div class="v">${S.data.clients.length}</div></div>
        <div class="card stat grn"><div class="ic">${I.doc}</div><div class="k">Órdenes este mes</div><div class="v">${ordMes.length}</div></div>
      </div>
      <div class="grid2">
        <div>
          <div class="sect-title">🔔 Clientes para avisar ${late.length > 4 ? `<button class="btn ghost sm" data-go="alertas" style="margin-left:auto">Ver todos →</button>` : ""}</div>
          <div class="alerts" id="al"></div>
        </div>
        <div>
          <div class="sect-title">🧾 Últimas órdenes</div>
          <div class="card">${recent.length ? `<table class="t"><tbody>${recent.map((o) => {
            const c = clientById(o.clienteId);
            return `<tr class="click" data-o="${o.id}"><td><div class="name">${esc(fullName(c))}</div><div class="muted">${fdate(o.fecha)} · #${o.numero}</div></td><td style="text-align:right"><span class="plate">${esc(c.patente || "—")}</span></td></tr>`;
          }).join("")}</tbody></table>` : `<div class="empty"><div class="big">🧾</div>Todavía no hay órdenes</div>`}</div>
        </div>
      </div>`;
    alertList($("#al"), late.slice(0, 4), `<div class="card empty"><div class="big">✅</div>No hay clientes vencidos. ¡Todo al día!</div>`);
    $("#nc").onclick = () => clientForm();
    $("#no").onclick = () => orderForm();
    $$("[data-o]", m).forEach((r) => (r.onclick = () => orderView(r.dataset.o)));
    $$("[data-go]", m).forEach((b) => (b.onclick = () => { S.view = b.dataset.go; render(); }));
  }

  function alertList(el, rows, emptyHtml) {
    if (!rows.length) { el.innerHTML = emptyHtml; return; }
    el.innerHTML = rows.map(({ c, st }) => `
      <div class="card al ${st.kind}">
        <div class="av">${esc(initials(c).toUpperCase() || "?")}</div>
        <div class="body">
          <div class="name">${esc(fullName(c))}</div>
          <div class="meta"><span class="plate">${esc(c.patente || "—")}</span><span class="muted">${esc(c.vehiculo || "")}</span>${badge(st)}</div>
          <div class="muted" style="margin-top:4px">Último service: ${fdate(st.last.fecha)} · ${kmf(st.last.km)}${c.avisadoAt ? ` · Avisado el ${fdate(c.avisadoAt.slice(0, 10))}` : ""}</div>
        </div>
        <div class="acts">
          ${st.kind === "avisado" ? `<button class="btn sm" data-undo="${c.id}">Desmarcar</button>` : `<button class="btn wa" data-wa="${c.id}">${I.wa} Avisar</button><button class="btn sm" data-done="${c.id}" title="Marcar como avisado sin enviar">✓ Avisado</button>`}
        </div>
      </div>`).join("");
    $$("[data-wa]", el).forEach((b) => (b.onclick = async () => {
      const c = clientById(b.dataset.wa);
      const st = clientStatus(c);
      openWhatsApp(c.telefono, fillTpl(S.data.config.mensajeRecordatorio, c, { dias: st.since }));
      await markAvisado(c.id, false);
    }));
    $$("[data-done]", el).forEach((b) => (b.onclick = () => markAvisado(b.dataset.done, false)));
    $$("[data-undo]", el).forEach((b) => (b.onclick = () => markAvisado(b.dataset.undo, true)));
  }
  async function markAvisado(id, undo) {
    const c = await api(`clients/${id}/avisado`, { method: "POST", body: { undo } });
    Object.assign(clientById(id), c);
    toast(undo ? "Desmarcado" : "Marcado como avisado ✓");
    render();
  }

  function vAlertas(m) {
    const all = S.data.clients.map((c) => ({ c, st: clientStatus(c) }));
    const groups = {
      avisar: all.filter((x) => x.st.kind === "late").sort((a, b) => a.st.left - b.st.left),
      proximos: all.filter((x) => x.st.kind === "soon").sort((a, b) => a.st.left - b.st.left),
      avisados: all.filter((x) => x.st.kind === "avisado").sort((a, b) => (b.c.avisadoAt || "").localeCompare(a.c.avisadoAt || "")),
    };
    m.innerHTML = `
      <div class="top"><div><h1>Alertas</h1><div class="sub">Clientes a los que les toca volver según el plazo de su último service.</div></div></div>
      <div class="tabs" style="margin-bottom:16px;display:inline-flex">
        <button data-t="avisar" class="${S.tab === "avisar" ? "on" : ""}">Para avisar (${groups.avisar.length})</button>
        <button data-t="proximos" class="${S.tab === "proximos" ? "on" : ""}">Próximos 7 días (${groups.proximos.length})</button>
        <button data-t="avisados" class="${S.tab === "avisados" ? "on" : ""}">Ya avisados (${groups.avisados.length})</button>
      </div>
      <div class="alerts" id="al"></div>`;
    const empty = { avisar: "✅ No hay clientes vencidos.", proximos: "Nadie vence en los próximos 7 días.", avisados: "Todavía no marcaste avisos." }[S.tab];
    alertList($("#al"), groups[S.tab], `<div class="card empty">${empty}</div>`);
    $$("[data-t]", m).forEach((b) => (b.onclick = () => { S.tab = b.dataset.t; render(); }));
  }

  function vClientes(m) {
    m.innerHTML = `
      <div class="top"><div><h1>Clientes</h1><div class="sub">${S.data.clients.length} registrados</div></div><button class="btn pri" id="nc">${I.plus} Nuevo cliente</button></div>
      <div class="card">
        <div class="toolbar"><div class="search">${I.search}<input class="in" id="q" placeholder="Buscar por nombre, patente, teléfono o vehículo…" value="${esc(S.q)}"></div></div>
        <div id="list"></div>
      </div>`;
    const draw = () => {
      const q = S.q.toLowerCase().trim();
      const rows = S.data.clients
        .filter((c) => !q || [c.nombre, c.apellido, c.patente, c.telefono, c.vehiculo, c.email].join(" ").toLowerCase().includes(q))
        .sort((a, b) => fullName(a).localeCompare(fullName(b)));
      $("#list").innerHTML = rows.length ? `<table class="t"><thead><tr><th>Cliente</th><th>Vehículo</th><th class="hide-m">Teléfono</th><th class="hide-m">Estado</th><th></th></tr></thead><tbody>
        ${rows.map((c) => `<tr class="click" data-c="${c.id}">
          <td><div class="name">${esc(fullName(c))}</div><div class="muted">${esc(c.email || "")}</div></td>
          <td><span class="plate">${esc(c.patente || "—")}</span><div class="muted" style="margin-top:4px">${esc(c.vehiculo || "")}</div></td>
          <td class="hide-m">${esc(c.telefono || "—")}</td>
          <td class="hide-m">${badge(clientStatus(c))}</td>
          <td><div class="acts"><button class="btn sm wa" data-wa="${c.id}" title="WhatsApp">${I.wa}</button><button class="btn sm" data-new="${c.id}">+ Orden</button></div></td>
        </tr>`).join("")}</tbody></table>` : `<div class="empty"><div class="big">👥</div>${q ? "Sin resultados" : "Cargá tu primer cliente"}</div>`;
      $$("[data-c]").forEach((r) => (r.onclick = (e) => { if (!e.target.closest("button")) clientView(r.dataset.c); }));
      $$("[data-wa]").forEach((b) => (b.onclick = () => { const c = clientById(b.dataset.wa); openWhatsApp(c.telefono, `¡Hola ${c.nombre}! Te escribimos desde ${S.data.config.nombre}. `); }));
      $$("[data-new]").forEach((b) => (b.onclick = () => orderForm(null, b.dataset.new)));
    };
    $("#q").oninput = (e) => { S.q = e.target.value; draw(); };
    $("#nc").onclick = () => clientForm();
    draw();
  }

  function vOrdenes(m) {
    m.innerHTML = `
      <div class="top"><div><h1>Órdenes de trabajo</h1><div class="sub">${S.data.orders.length} en total</div></div><button class="btn pri" id="no">${I.plus} Nueva orden</button></div>
      <div class="card">
        <div class="toolbar"><div class="search">${I.search}<input class="in" id="q" placeholder="Buscar por cliente, patente o número…" value="${esc(S.q)}"></div></div>
        <div id="list"></div>
      </div>`;
    const draw = () => {
      const q = S.q.toLowerCase().trim();
      const rows = [...S.data.orders]
        .map((o) => ({ o, c: clientById(o.clienteId) }))
        .filter(({ o, c }) => !q || [fullName(c), c.patente, o.numero, c.vehiculo].join(" ").toLowerCase().includes(q))
        .sort((a, b) => (b.o.fecha + b.o.createdAt).localeCompare(a.o.fecha + a.o.createdAt));
      $("#list").innerHTML = rows.length ? `<table class="t"><thead><tr><th>N°</th><th>Fecha</th><th>Cliente</th><th class="hide-m">KM</th><th style="text-align:right">Total</th></tr></thead><tbody>
        ${rows.map(({ o, c }) => `<tr class="click" data-o="${o.id}">
          <td class="mono">#${String(o.numero).padStart(5, "0")}</td><td>${fdate(o.fecha)}</td>
          <td><div class="name">${esc(fullName(c))}</div><span class="plate">${esc(c.patente || "—")}</span></td>
          <td class="hide-m mono">${kmf(o.km)}</td><td style="text-align:right;font-weight:700">${money(o.total)}</td></tr>`).join("")}
        </tbody></table>` : `<div class="empty"><div class="big">🧾</div>${q ? "Sin resultados" : "Todavía no hay órdenes"}</div>`;
      $$("[data-o]").forEach((r) => (r.onclick = () => orderView(r.dataset.o)));
    };
    $("#q").oninput = (e) => { S.q = e.target.value; draw(); };
    $("#no").onclick = () => orderForm();
    draw();
  }

  // ---------- Cliente: formulario y ficha ----------
  function clientForm(c = {}, after) {
    const edit = !!c.id;
    modal({
      title: edit ? "Editar cliente" : "Nuevo cliente",
      body: `<form id="cf">
        <div class="row"><label class="f"><span>Nombre *</span><input class="in" name="nombre" required value="${esc(c.nombre)}"></label>
        <label class="f"><span>Apellido</span><input class="in" name="apellido" value="${esc(c.apellido)}"></label></div>
        <div class="row"><label class="f"><span>Teléfono / WhatsApp</span><input class="in" name="telefono" inputmode="tel" placeholder="11 2345 6789" value="${esc(c.telefono)}"></label>
        <label class="f"><span>Email</span><input class="in" type="email" name="email" value="${esc(c.email)}"></label></div>
        <div class="row"><label class="f"><span>Vehículo</span><input class="in" name="vehiculo" placeholder="Toyota Etios" value="${esc(c.vehiculo)}"></label>
        <label class="f"><span>Año</span><input class="in" name="anio" inputmode="numeric" value="${esc(c.anio)}"></label>
        <label class="f"><span>Patente</span><input class="in mono" name="patente" style="text-transform:uppercase" value="${esc(c.patente)}"></label></div>
        <label class="f"><span>Notas</span><textarea class="in" name="notas" rows="2">${esc(c.notas)}</textarea></label>
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn pri" id="sv">Guardar</button>`,
      onMount: (el, close) => {
        $("#sv", el).onclick = (e) => {
          const f = $("#cf", el);
          if (!f.reportValidity()) return;
          busy(e.target, async () => {
            const r = await api("clients", { method: "POST", body: { ...Object.fromEntries(new FormData(f)), id: c.id } });
            const i = S.data.clients.findIndex((x) => x.id === r.id);
            if (i >= 0) S.data.clients[i] = r; else S.data.clients.push(r);
            close(); toast("Cliente guardado ✓");
            if (after) after(r); else render();
          });
        };
      },
    });
  }

  function clientView(id) {
    const c = clientById(id);
    const os = ordersOf(id);
    const st = clientStatus(c);
    modal({
      title: esc(fullName(c)),
      wide: true,
      body: `
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px">
          <span class="plate">${esc(c.patente || "—")}</span><b>${esc(c.vehiculo || "")}</b> ${c.anio ? `<span class="muted">(${esc(c.anio)})</span>` : ""} ${badge(st)}
        </div>
        <div class="row" style="margin-bottom:16px">
          <div><div class="muted">Teléfono</div><b>${esc(c.telefono || "—")}</b></div>
          <div><div class="muted">Email</div><b>${esc(c.email || "—")}</b></div>
          <div><div class="muted">Próximo aviso</div><b>${st.due ? fdate(st.due) : "—"}</b></div>
        </div>
        ${c.notas ? `<div class="hint" style="margin-bottom:16px">📝 ${esc(c.notas)}</div>` : ""}
        <div class="sect-title">Historial de services (${os.length})</div>
        <div class="card">${os.length ? `<table class="t"><tbody>${os.map((o) => `<tr class="click" data-o="${o.id}"><td class="mono">#${String(o.numero).padStart(5, "0")}</td><td>${fdate(o.fecha)}</td><td class="mono hide-m">${kmf(o.km)}</td><td class="muted hide-m">${esc(o.items.map((i) => i.desc).join(", ").slice(0, 60))}</td><td style="text-align:right;font-weight:700">${money(o.total)}</td></tr>`).join("")}</tbody></table>` : `<div class="empty">Sin órdenes todavía</div>`}</div>`,
      foot: `<button class="btn danger" id="del">Eliminar</button><span style="flex:1"></span><button class="btn" id="ed">Editar</button><button class="btn wa" id="wa">${I.wa} WhatsApp</button><button class="btn pri" id="no">${I.plus} Nueva orden</button>`,
      onMount: (el, close) => {
        $$("[data-o]", el).forEach((r) => (r.onclick = () => { close(); orderView(r.dataset.o); }));
        $("#ed", el).onclick = () => { close(); clientForm(c); };
        $("#wa", el).onclick = () => openWhatsApp(c.telefono, `¡Hola ${c.nombre}! Te escribimos desde ${S.data.config.nombre}. `);
        $("#no", el).onclick = () => { close(); orderForm(null, id); };
        $("#del", el).onclick = async () => {
          if (!(await confirmBox(`¿Eliminar a <b>${esc(fullName(c))}</b> y sus ${os.length} órdenes? No se puede deshacer.`))) return;
          await busy(null, async () => {
            await api("clients/" + id, { method: "DELETE" });
            S.data.clients = S.data.clients.filter((x) => x.id !== id);
            S.data.orders = S.data.orders.filter((x) => x.clienteId !== id);
            close(); toast("Cliente eliminado"); render();
          });
        };
      },
    });
  }

  // ---------- Orden: formulario ----------
  const QUICK = [
    ["ACEITE", "Aceite de motor"], ["", "Filtro de aceite"], ["", "Filtro de aire"], ["", "Filtro habitáculo"],
    ["", "Filtro de combustible"], ["MO", "Mano de obra"], ["", "Engrase / revisión de niveles"],
  ];
  function orderForm(o = null, clienteId = null) {
    const cfg = S.data.config;
    const edit = !!o;
    o = o ? JSON.parse(JSON.stringify(o)) : {
      clienteId: clienteId || "", fecha: today(), km: "", proximoKm: "", diasAviso: cfg.diasAvisoDefault || 90,
      filtros: "", medioPago: "Efectivo", estado: "Finalizado", observaciones: "", mecanico: "", items: [],
    };
    if (!o.items.length) o.items.push({ cant: 1, codigo: "", desc: "", precio: "" });
    const clientsSorted = [...S.data.clients].sort((a, b) => fullName(a).localeCompare(fullName(b)));
    modal({
      title: edit ? `Editar orden #${o.numero}` : "Nueva orden de trabajo",
      wide: true,
      body: `<form id="of" autocomplete="off">
        <div class="row">
          <label class="f" style="grid-column:span 2"><span>Cliente *</span>
            <select class="in" name="clienteId" required>
              <option value="">— Elegí un cliente —</option>
              ${clientsSorted.map((c) => `<option value="${c.id}" ${c.id === o.clienteId ? "selected" : ""}>${esc(fullName(c))}${c.patente ? " · " + esc(c.patente) : ""}</option>`).join("")}
              <option value="__new">＋ Cargar cliente nuevo…</option>
            </select></label>
          <label class="f"><span>Fecha</span><input class="in" type="date" name="fecha" value="${o.fecha}"></label>
        </div>
        <div class="row">
          <label class="f"><span>KM actual</span><input class="in mono" name="km" inputmode="numeric" value="${o.km || ""}"></label>
          <label class="f"><span>Próximo service (KM)</span><input class="in mono" name="proximoKm" inputmode="numeric" value="${o.proximoKm || ""}"></label>
          <label class="f"><span>Avisar al cliente en (días)</span><input class="in" name="diasAviso" type="number" min="1" value="${o.diasAviso}"></label>
        </div>
        <div class="chips" style="margin-top:-6px">${[30, 60, 90, 120, 180].map((d) => `<button type="button" class="chip" data-d="${d}">${d} días</button>`).join("")}</div>
        <div class="sect-title" style="margin-top:8px">Trabajos, repuestos e insumos</div>
        <div class="chips">${QUICK.map(([c, d], i) => `<button type="button" class="chip" data-q="${i}">+ ${d}</button>`).join("")}</div>
        <div style="overflow:auto"><table class="items"><thead><tr><th style="width:64px">Cant.</th><th style="width:120px">Código</th><th>Descripción</th><th style="width:120px">P. unitario</th><th style="width:30px"></th></tr></thead><tbody id="it"></tbody></table></div>
        <button type="button" class="btn sm" id="addi">${I.plus} Agregar ítem</button>
        <div class="sumline" style="margin:14px 0 18px"><span>Total</span><span id="tot" class="mono">$ 0</span></div>
        <div class="row">
          <label class="f"><span>Filtros / revisión</span><input class="in" name="filtros" placeholder="Revisados en fosa" value="${esc(o.filtros)}"></label>
          <label class="f"><span>Medio de pago</span><select class="in" name="medioPago">${["Efectivo", "Transferencia", "Débito", "Crédito", "Mercado Pago", "Cuenta corriente", "Pendiente"].map((x) => `<option ${x === o.medioPago ? "selected" : ""}>${x}</option>`).join("")}</select></label>
          <label class="f"><span>Estado</span><select class="in" name="estado">${["Finalizado", "En proceso", "Pendiente", "Presupuesto"].map((x) => `<option ${x === o.estado ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        </div>
        <div class="row">
          <label class="f"><span>Mecánico responsable</span><input class="in" name="mecanico" value="${esc(o.mecanico)}"></label>
        </div>
        <label class="f"><span>Observaciones</span><textarea class="in" name="observaciones" rows="2">${esc(o.observaciones)}</textarea></label>
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn pri" id="sv">Guardar y ver orden</button>`,
      onMount: (el, close) => {
        const f = $("#of", el);
        const tb = $("#it", el);
        const sync = () => {
          o.items = $$("tr", tb).map((tr) => ({
            cant: $("[data-k=cant]", tr).value, codigo: $("[data-k=codigo]", tr).value,
            desc: $("[data-k=desc]", tr).value, precio: $("[data-k=precio]", tr).value,
          }));
          const tot = o.items.reduce((a, i) => a + (parseMoney(i.cant) || 0) * parseMoney(i.precio), 0);
          $("#tot", el).textContent = money(tot);
        };
        const drawItems = () => {
          tb.innerHTML = o.items.map((i) => `<tr>
            <td><input class="in" data-k="cant" inputmode="decimal" value="${esc(i.cant)}"></td>
            <td><input class="in mono" data-k="codigo" value="${esc(i.codigo)}"></td>
            <td><input class="in" data-k="desc" value="${esc(i.desc)}" placeholder="Ej: Valvoline 10W40 x 4 lts"></td>
            <td><input class="in mono" data-k="precio" inputmode="decimal" value="${esc(i.precio)}" placeholder="0"></td>
            <td><button type="button" class="x" title="Quitar">×</button></td></tr>`).join("");
          $$(".x", tb).forEach((b, idx) => (b.onclick = () => { sync(); o.items.splice(idx, 1); drawItems(); }));
          sync();
        };
        tb.addEventListener("input", sync);
        drawItems();
        $("#addi", el).onclick = () => { sync(); o.items.push({ cant: 1, codigo: "", desc: "", precio: "" }); drawItems(); $$("[data-k=desc]", tb).pop().focus(); };
        $$("[data-q]", el).forEach((b) => (b.onclick = () => {
          sync();
          const [codigo, desc] = QUICK[b.dataset.q];
          const empty = o.items.findIndex((i) => !i.desc && !i.codigo);
          const item = { cant: 1, codigo, desc, precio: "" };
          if (empty >= 0) o.items[empty] = item; else o.items.push(item);
          drawItems();
        }));
        $$("[data-d]", el).forEach((b) => (b.onclick = () => (f.diasAviso.value = b.dataset.d)));
        f.km.addEventListener("input", () => {
          const k = Number(f.km.value.replace(/\D/g, ""));
          if (k && !f.proximoKm.dataset.touched) f.proximoKm.value = k + Number(cfg.kmServiceDefault || 10000);
        });
        f.proximoKm.addEventListener("input", () => (f.proximoKm.dataset.touched = 1));
        f.clienteId.addEventListener("change", () => {
          if (f.clienteId.value !== "__new") return;
          f.clienteId.value = "";
          clientForm({}, (nc) => {
            const opt = new Option(fullName(nc) + (nc.patente ? " · " + nc.patente : ""), nc.id, true, true);
            f.clienteId.add(opt, f.clienteId.options[f.clienteId.options.length - 1]);
            f.clienteId.value = nc.id;
          });
        });
        $("#sv", el).onclick = (e) => {
          if (!f.reportValidity()) return;
          sync();
          const fd = Object.fromEntries(new FormData(f));
          const body = {
            ...o, ...fd,
            km: Number(String(fd.km).replace(/\D/g, "")) || 0,
            proximoKm: Number(String(fd.proximoKm).replace(/\D/g, "")) || 0,
            diasAviso: Number(fd.diasAviso) || 90,
            items: o.items.map((i) => ({ ...i, cant: parseMoney(i.cant) || 1, precio: parseMoney(i.precio) })),
          };
          busy(e.target, async () => {
            const r = await api("orders", { method: "POST", body });
            await reload();
            close(); toast("Orden guardada ✓"); render();
            orderView(r.id);
          });
        };
      },
    });
  }

  // ---------- Orden: vista + PDF + WhatsApp ----------
  function orderView(id) {
    const o = S.data.orders.find((x) => x.id === id);
    if (!o) return;
    const c = clientById(o.clienteId);
    const cfg = S.data.config;
    const sendHint = isMobile
      ? "Se abre el menú de compartir con el PDF: elegí <b>WhatsApp</b> y el contacto. El mensaje queda copiado, mantené apretado en el comentario y tocá <b>Pegar</b>."
      : `Se descarga el PDF y se abre el chat del cliente en <b>${waLabel()}</b> con el mensaje listo: arrastrá el PDF descargado al chat y enviá.`;
    modal({
      title: `Orden #${String(o.numero).padStart(5, "0")}`,
      wide: true,
      body: `<div class="preview-wrap"><div id="doc">${OT.render({ taller: cfg, cliente: c, order: o })}</div></div>
        <p class="hint" style="margin:12px 0 0">💡 ${sendHint} El PDF se arma en tu equipo en el momento y <b>no se guarda en el sistema</b>.</p>`,
      foot: `<button class="btn danger" id="del">Eliminar</button><span style="flex:1"></span><button class="btn" id="ed">Editar</button><button class="btn" id="pdf" disabled>⬇ Descargar PDF</button><button class="btn" id="sh" style="display:none" title="Abre el menú Compartir del sistema (WhatsApp Escritorio aparece si está instalado)">📎 Compartir…</button><button class="btn wa" id="wa" disabled>Preparando PDF…</button>`,
      onMount: (el, close) => {
        const text = () => fillTpl(cfg.mensajeOrden, c, { numero: o.numero, total: money(o.total) });
        const name = OT.fileName(c, o);
        let file = null;
        // El PDF se prepara apenas se abre la orden, así el envío es inmediato
        OT.toPdfBlob($("#doc .ot", el)).then((blob) => {
          file = new File([blob], name, { type: "application/pdf" });
          // Algunos navegadores tienen share() pero no canShare(): en ese caso se intenta igual
          const canShare = !!navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }));
          $("#pdf", el).disabled = false;
          $("#wa", el).disabled = false;
          $("#wa", el).innerHTML = `${I.wa} Enviar PDF por WhatsApp`;
          if (canShare && !isMobile) $("#sh", el).style.display = "";
          el.dataset.canShare = canShare ? "1" : "";
        }).catch((e) => { $("#wa", el).textContent = "Error al generar el PDF"; toast("⚠️ " + e.message); });

        const download = () => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(file);
          a.download = name; a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        };
        // Plan B si el navegador no deja compartir archivos: dos botones, cada uno con su propio toque
        const fallback = () => modal({
          title: "Enviar la orden por WhatsApp",
          body: `<p class="hint" style="margin-top:0">Este navegador no permite compartir el archivo directo. Hacelo en 2 pasos:</p>
            <div style="display:grid;gap:10px">
              <button class="btn" id="f1" style="padding:14px">1. ⬇ Descargar el PDF</button>
              <button class="btn wa" id="f2" style="padding:14px">${I.wa} 2. Abrir el chat de ${esc(c.nombre || "cliente")}</button>
            </div>
            <p class="hint" style="margin-bottom:0">En el chat tocá 📎 → <b>Documento</b> y elegí el PDF descargado. Si usás <b>Samsung Internet</b> u otro navegador, probá abrir el sistema con <b>Google Chrome</b>: ahí se comparte directo.</p>`,
          onMount: (m) => {
            $("#f1", m).onclick = download;
            $("#f2", m).onclick = () => openWhatsApp(c.telefono, text());
          },
        });
        const share = async () => {
          // Se copia el mensaje (para pegarlo en el chat) y se comparte sólo el archivo:
          // compartir archivo + texto junto falla en varios celulares Android.
          try { await navigator.clipboard?.writeText(text()); } catch {}
          try {
            await navigator.share({ files: [file] });
          } catch (e) {
            if (e.name === "AbortError") return;
            fallback();
          }
        };
        $("#pdf", el).onclick = download;
        $("#sh", el).onclick = share;
        $("#wa", el).onclick = () => {
          if (!file) return;
          if (isMobile) return el.dataset.canShare ? share() : fallback();
          if (!waNumber(c.telefono)) return toast("⚠️ El cliente no tiene teléfono cargado");
          const go = () => { download(); openWhatsApp(c.telefono, text()); toast("PDF descargado: arrastralo al chat y enviá"); };
          if (!waMode()) chooseWhatsApp(go); else go();
        };
        $("#ed", el).onclick = () => { close(); orderForm(o); };
        $("#del", el).onclick = async () => {
          if (!(await confirmBox(`¿Eliminar la orden #${o.numero}?`))) return;
          await busy(null, async () => {
            await api("orders/" + o.id, { method: "DELETE" });
            S.data.orders = S.data.orders.filter((x) => x.id !== o.id);
            close(); toast("Orden eliminada"); render();
          });
        };
      },
    });
  }

  // ---------- Ajustes ----------
  function vConfig(m) {
    const c = S.data.config;
    m.innerHTML = `
      <div class="top"><div><h1>Ajustes del taller</h1><div class="sub">Estos datos aparecen en la orden de trabajo y en los mensajes.</div></div></div>
      <div class="grid2">
        <div class="card pad">
          <form id="cfg">
            <div class="sect-title">🏪 Datos del taller</div>
            <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px">
              <div id="lg" style="width:72px;height:72px;border-radius:14px;border:1px dashed #cbd5e1;display:grid;place-items:center;overflow:hidden;background:#fafbfc">${c.logo ? `<img src="${esc(c.logo)}" style="width:100%;height:100%;object-fit:contain">` : "Logo"}</div>
              <div><label class="btn sm">Subir logo<input type="file" accept="image/*" id="lf" hidden></label> ${c.logo ? `<button type="button" class="btn sm ghost" id="lr">Quitar</button>` : ""}<div class="hint" style="margin-top:6px">PNG o JPG. Se achica automáticamente.</div></div>
            </div>
            <div class="row"><label class="f"><span>Nombre</span><input class="in" name="nombre" value="${esc(c.nombre)}"></label>
            <label class="f"><span>Rubro / subtítulo</span><input class="in" name="subtitulo" value="${esc(c.subtitulo)}"></label></div>
            <label class="f"><span>Direcciones (una por línea)</span><textarea class="in" name="direcciones" rows="2">${esc(c.direcciones)}</textarea></label>
            <div class="row"><label class="f"><span>Teléfono</span><input class="in" name="telefono" value="${esc(c.telefono)}"></label>
            <label class="f"><span>Email</span><input class="in" name="email" value="${esc(c.email)}"></label></div>
            <div class="row"><label class="f"><span>Leyenda</span><input class="in" name="leyenda" value="${esc(c.leyenda)}"></label>
            <label class="f"><span>Color</span><input class="in" type="color" name="color" value="${esc(c.color)}" style="height:44px;padding:4px"></label></div>
            <div class="sect-title" style="margin-top:8px">⚙️ Valores por defecto</div>
            <div class="row"><label class="f"><span>Avisar a los (días)</span><input class="in" type="number" name="diasAvisoDefault" value="${c.diasAvisoDefault}"></label>
            <label class="f"><span>Próximo service cada (km)</span><input class="in" type="number" name="kmServiceDefault" value="${c.kmServiceDefault}"></label>
            <label class="f"><span>Prefijo WhatsApp</span><input class="in mono" name="prefijoWhatsapp" value="${esc(c.prefijoWhatsapp)}"></label></div>
            <div class="hint" style="margin:-6px 0 14px">Argentina: <b>549</b> + código de área sin 0 + número sin 15 (ej: 5491123456789).</div>
            <div class="sect-title" style="margin-top:8px">💬 Mensajes de WhatsApp</div>
            <label class="f"><span>Recordatorio de service</span><textarea class="in" name="mensajeRecordatorio" rows="3">${esc(c.mensajeRecordatorio)}</textarea></label>
            <label class="f"><span>Envío de orden de trabajo</span><textarea class="in" name="mensajeOrden" rows="5">${esc(c.mensajeOrden)}</textarea></label>
            <div class="hint" style="margin:-6px 0 16px">Variables: {nombre} {apellido} {vehiculo} {patente} {taller} {dias} · en la orden también {numero} {total}</div>
            <button class="btn pri" id="sv">Guardar cambios</button>
          </form>
        </div>
        <div style="display:grid;gap:18px;align-content:start">
          <div class="card pad">
            <div class="sect-title">🔐 Cambiar contraseña</div>
            <form id="pw">
              <label class="f"><span>Contraseña actual</span><input class="in" type="password" name="actual" required></label>
              <label class="f"><span>Nueva contraseña</span><input class="in" type="password" name="nueva" minlength="6" required></label>
              <button class="btn">Actualizar</button>
            </form>
          </div>
          <div class="card pad">
            <div class="sect-title">💾 Copia de seguridad</div>
            <p class="hint" style="margin-top:0">Descargá todos tus clientes y órdenes en un archivo.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="bk">Descargar (JSON)</button><button class="btn" id="csv">Clientes (Excel/CSV)</button></div>
          </div>
        </div>
      </div>`;
    let logo = c.logo;
    $("#lf").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      logo = await resizeImage(file, 320);
      $("#lg").innerHTML = `<img src="${logo}" style="width:100%;height:100%;object-fit:contain">`;
    };
    if ($("#lr")) $("#lr").onclick = () => { logo = ""; $("#lg").textContent = "Logo"; };
    $("#cfg").onsubmit = (e) => {
      e.preventDefault();
      busy($("#sv"), async () => {
        S.data.config = await api("config", { method: "PUT", body: { ...Object.fromEntries(new FormData(e.target)), logo } });
        toast("Ajustes guardados ✓"); render();
      });
    };
    $("#pw").onsubmit = (e) => {
      e.preventDefault();
      busy($("button", e.target), async () => {
        await api("password", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
        e.target.reset(); toast("Contraseña actualizada ✓");
      });
    };
    $("#bk").onclick = () => dl(`backup-${today()}.json`, JSON.stringify(S.data, null, 2), "application/json");
    $("#csv").onclick = () => {
      const head = ["Nombre", "Apellido", "Telefono", "Email", "Vehiculo", "Anio", "Patente", "Ultimo service", "Proximo aviso"];
      const rows = S.data.clients.map((x) => { const st = clientStatus(x); return [x.nombre, x.apellido, x.telefono, x.email, x.vehiculo, x.anio, x.patente, st.last ? st.last.fecha : "", st.due || ""]; });
      const csv = "﻿" + [head, ...rows].map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
      dl(`clientes-${today()}.csv`, csv, "text/csv");
    };
  }
  function dl(name, content, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; a.click();
  }
  function resizeImage(file, max) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        res(cv.toDataURL("image/png"));
      };
      img.onerror = rej;
      img.src = URL.createObjectURL(file);
    });
  }

  // ---------- Vistas administrador ----------
  async function vTalleres(m) {
    m.innerHTML = `<div class="top"><div><h1>Talleres</h1><div class="sub">Cada taller tiene su propio usuario y sus datos separados.</div></div><button class="btn pri" id="nt">${I.plus} Nuevo taller</button></div><div class="card" id="list"><div class="empty">Cargando…</div></div>`;
    $("#nt").onclick = () => tallerForm();
    let list;
    try { list = await api("admin/talleres"); } catch (e) { $("#list").innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    $("#list").innerHTML = list.length ? `<table class="t"><thead><tr><th>Taller</th><th>Usuario</th><th class="hide-m">Clientes</th><th class="hide-m">Órdenes</th><th>Estado</th><th></th></tr></thead><tbody>
      ${list.map((t) => `<tr><td><div class="name">${esc(t.nombre)}</div><div class="muted">${esc(t.contacto || "")}</div></td><td class="mono">${esc(t.username)}</td>
        <td class="hide-m">${t.clientes}</td><td class="hide-m">${t.ordenes}</td>
        <td>${t.active ? `<span class="badge b-grn">Activo</span>` : `<span class="badge b-red">Suspendido</span>`}</td>
        <td><div class="acts"><button class="btn sm" data-tg="${t.id}" data-a="${t.active}">${t.active ? "Suspender" : "Activar"}</button><button class="btn sm" data-pw="${t.id}">Clave</button><button class="btn sm danger" data-del="${t.id}">Borrar</button></div></td></tr>`).join("")}
      </tbody></table>` : `<div class="empty"><div class="big">🏪</div>Creá el primer taller para empezar.</div>`;
    $$("[data-tg]").forEach((b) => (b.onclick = () => busy(b, async () => { await api("admin/talleres/" + b.dataset.tg, { method: "PATCH", body: { active: b.dataset.a !== "true" } }); render(); })));
    $$("[data-pw]").forEach((b) => (b.onclick = () => {
      modal({
        title: "Nueva contraseña", body: `<label class="f"><span>Contraseña nueva para el taller</span><input class="in" id="np" minlength="6"></label>`,
        foot: `<button class="btn" data-close>Cancelar</button><button class="btn pri" id="ok">Guardar</button>`,
        onMount: (el, close) => ($("#ok", el).onclick = (e) => busy(e.target, async () => { await api("admin/talleres/" + b.dataset.pw, { method: "PATCH", body: { password: $("#np", el).value } }); close(); toast("Contraseña cambiada ✓"); })),
      });
    }));
    $$("[data-del]").forEach((b) => (b.onclick = async () => {
      const t = list.find((x) => x.id === b.dataset.del);
      if (!(await confirmBox(`¿Borrar <b>${esc(t.nombre)}</b> con todos sus clientes y órdenes? No se puede deshacer.`))) return;
      busy(b, async () => { await api("admin/talleres/" + t.id, { method: "DELETE" }); toast("Taller borrado"); render(); });
    }));
  }
  function tallerForm() {
    modal({
      title: "Nuevo taller",
      body: `<form id="tf">
        <label class="f"><span>Nombre del taller *</span><input class="in" name="nombre" required placeholder="Lubricentro 2.0"></label>
        <label class="f"><span>Contacto (opcional)</span><input class="in" name="contacto" placeholder="Dueño, teléfono…"></label>
        <div class="row"><label class="f"><span>Usuario *</span><input class="in" name="username" required autocapitalize="none" placeholder="lubri20"></label>
        <label class="f"><span>Contraseña *</span><input class="in" name="password" required minlength="6"></label></div>
        <p class="hint" style="margin:0">Pasale estos datos al taller para que ingrese.</p></form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn pri" id="ok">Crear taller</button>`,
      onMount: (el, close) => ($("#ok", el).onclick = (e) => {
        const f = $("#tf", el);
        if (!f.reportValidity()) return;
        busy(e.target, async () => { await api("admin/talleres", { method: "POST", body: Object.fromEntries(new FormData(f)) }); close(); toast("Taller creado ✓"); render(); });
      }),
    });
  }
  function vCuenta(m) {
    m.innerHTML = `<div class="top"><div><h1>Mi cuenta</h1><div class="sub">Administrador: ${esc(S.user.username)}</div></div></div>
      <div class="card pad" style="max-width:420px"><div class="sect-title">🔐 Cambiar contraseña</div>
      <form id="pw"><label class="f"><span>Contraseña actual</span><input class="in" type="password" name="actual" required></label>
      <label class="f"><span>Nueva contraseña</span><input class="in" type="password" name="nueva" minlength="6" required></label><button class="btn pri">Actualizar</button></form></div>`;
    $("#pw").onsubmit = (e) => { e.preventDefault(); busy($("button", e.target), async () => { await api("password", { method: "POST", body: Object.fromEntries(new FormData(e.target)) }); e.target.reset(); toast("Contraseña actualizada ✓"); }); };
  }

  // ---------- Arranque ----------
  async function boot() {
    root.innerHTML = `<div class="empty" style="padding-top:30vh">Cargando…</div>`;
    try {
      if (!S.token) {
        const st = await api("status");
        return st.needsSetup ? renderSetup() : renderLogin();
      }
      if (!S.user) S.user = (await api("me")).user;
      if (S.user.role === "admin") { S.view = "talleres"; S.data = null; }
      else { S.view = "inicio"; await reload(); }
      render();
    } catch (e) {
      if (!S.token) root.innerHTML = `<div class="empty" style="padding-top:30vh">No se pudo conectar: ${esc(e.message)}</div>`;
    }
  }
  boot();
})();
