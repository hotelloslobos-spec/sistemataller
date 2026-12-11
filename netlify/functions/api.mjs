// API única del sistema. Guarda todo como texto (JSON) en Netlify Blobs.
// No usa bases de datos externas.
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const config = { path: "/api/*" };

const store = () => getStore({ name: "talleres", consistency: "strong" });
const TOKEN_DAYS = 30;

// ---------- utilidades ----------
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const err = (msg, status = 400) => json({ error: msg }, status);
const uid = (n = 10) => crypto.randomBytes(n).toString("base64url");
const now = () => new Date().toISOString();
const clean = (v, max = 300) => (v == null ? "" : String(v).trim().slice(0, max));
const num = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const n = Number(String(v ?? "").replace(/[^\d.,-]/g, "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
const userKey = (u) => `users/${u.toLowerCase()}`;
const dataKey = (t) => `t/${t}/data`;

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}
function checkPassword(password, user) {
  const { hash } = hashPassword(password, user.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(user.hash, "hex"));
}

async function secret(s) {
  let sec = await s.get("sys/secret");
  if (!sec) {
    sec = crypto.randomBytes(32).toString("hex");
    await s.set("sys/secret", sec);
  }
  return sec;
}
async function makeToken(s, user) {
  const payload = Buffer.from(
    JSON.stringify({ u: user.username, exp: Date.now() + TOKEN_DAYS * 864e5 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", await secret(s)).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
async function auth(s, req) {
  const h = req.headers.get("authorization") || "";
  const token = h.replace(/^Bearer\s+/i, "");
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const good = crypto.createHmac("sha256", await secret(s)).update(payload).digest("base64url");
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  let data;
  try { data = JSON.parse(Buffer.from(payload, "base64url").toString()); } catch { return null; }
  if (!data.exp || data.exp < Date.now()) return null;
  const user = await s.get(userKey(data.u), { type: "json" });
  if (!user || user.active === false) return null;
  if (user.role === "taller") {
    const t = await s.get(`talleres/${user.tallerId}`, { type: "json" });
    if (!t || t.active === false) return null;
  }
  return user;
}
const publicUser = (u) => ({ username: u.username, role: u.role, tallerId: u.tallerId || null });

function defaultConfig(nombre = "Mi Taller") {
  return {
    nombre,
    subtitulo: "Lubricentro & Mecánica Automotor",
    direcciones: "",
    telefono: "",
    email: "",
    leyenda: "Atención especializada • Trabajos garantizados",
    logo: "",
    color: "#dc2626",
    prefijoWhatsapp: "549",
    diasAvisoDefault: 90,
    kmServiceDefault: 10000,
    mensajeRecordatorio:
      "¡Hola {nombre}! Te escribimos desde {taller}. Ya pasaron {dias} días desde el último cambio de aceite de tu {vehiculo} ({patente}). ¿Querés que te reservemos un turno? 🚗🔧",
    mensajeOrden:
      "¡Hola {nombre}! Desde {taller} te compartimos lo realizado en tu {vehiculo} (Patente: {patente}).\n\n📄 Orden de trabajo: {link}\n\n¡Muchas gracias por confiar en nosotros, nos ayudás mucho recomendando nuestro servicio! Saludos.",
  };
}

async function loadData(s, tallerId) {
  const d = await s.get(dataKey(tallerId), { type: "json" });
  return d || { config: defaultConfig(), clients: [], orders: [], seq: 0 };
}
const saveData = (s, tallerId, d) => s.setJSON(dataKey(tallerId), d);

function sanitizeClient(b, prev = {}) {
  return {
    ...prev,
    id: prev.id || uid(8),
    nombre: clean(b.nombre, 80),
    apellido: clean(b.apellido, 80),
    telefono: clean(b.telefono, 40),
    email: clean(b.email, 120),
    vehiculo: clean(b.vehiculo, 80),
    anio: clean(b.anio, 6),
    patente: clean(b.patente, 12).toUpperCase(),
    notas: clean(b.notas, 1000),
    createdAt: prev.createdAt || now(),
    updatedAt: now(),
  };
}

function sanitizeOrder(b, prev = {}) {
  const items = (Array.isArray(b.items) ? b.items : [])
    .slice(0, 40)
    .map((i) => ({
      cant: num(i.cant) || 1,
      codigo: clean(i.codigo, 40),
      desc: clean(i.desc, 200),
      precio: num(i.precio),
    }))
    .filter((i) => i.desc || i.codigo);
  const total = items.reduce((a, i) => a + i.cant * i.precio, 0);
  return {
    ...prev,
    id: prev.id || uid(8),
    clienteId: clean(b.clienteId, 20),
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(b.fecha) ? b.fecha : new Date().toISOString().slice(0, 10),
    km: num(b.km),
    proximoKm: num(b.proximoKm),
    diasAviso: Math.max(0, Math.min(730, Math.round(num(b.diasAviso)))) || 90,
    filtros: clean(b.filtros, 200),
    medioPago: clean(b.medioPago, 40),
    estado: clean(b.estado, 30) || "Finalizado",
    observaciones: clean(b.observaciones, 1500),
    mecanico: clean(b.mecanico, 80),
    items,
    total,
    updatedAt: now(),
    createdAt: prev.createdAt || now(),
  };
}

// Link público de la orden: guarda sólo un puntero, los datos se leen al momento
async function publishOrder(s, tallerId, order) {
  await s.setJSON(`pub/${order.publicToken}`, { t: tallerId, o: order.id });
}
async function readPublic(s, token) {
  const ptr = await s.get(`pub/${token}`, { type: "json" });
  if (!ptr) return null;
  const t = await s.get(`talleres/${ptr.t}`, { type: "json" });
  if (!t || t.active === false) return null;
  const d = await s.get(dataKey(ptr.t), { type: "json" });
  const order = d?.orders?.find((x) => x.id === ptr.o);
  if (!order) return null;
  const c = d.clients.find((x) => x.id === order.clienteId) || {};
  const { logo, nombre, subtitulo, direcciones, telefono, email, leyenda, color } = d.config;
  const { publicToken, ...o } = order;
  return {
    taller: { logo, nombre, subtitulo, direcciones, telefono, email, leyenda, color },
    cliente: { nombre: c.nombre, apellido: c.apellido, telefono: c.telefono, vehiculo: c.vehiculo, anio: c.anio, patente: c.patente },
    order: o,
  };
}

// ---------- router ----------
export default async (req) => {
  const s = store();
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  const method = req.method;
  let body = {};
  if (method !== "GET" && method !== "DELETE") {
    try { body = await req.json(); } catch { body = {}; }
  }

  try {
    // --- públicos ---
    if (parts[0] === "status" && method === "GET") {
      const admin = await s.get("sys/admin");
      return json({ needsSetup: !admin });
    }

    if (parts[0] === "setup" && method === "POST") {
      if (await s.get("sys/admin")) return err("El sistema ya está configurado", 403);
      const username = clean(body.username, 40).toLowerCase();
      const password = String(body.password || "");
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) return err("Usuario inválido (letras, números, . _ -)");
      if (password.length < 6) return err("La contraseña debe tener al menos 6 caracteres");
      const user = { username, role: "admin", active: true, ...hashPassword(password), createdAt: now() };
      await s.setJSON(userKey(username), user);
      await s.set("sys/admin", username);
      return json({ token: await makeToken(s, user), user: publicUser(user) });
    }

    if (parts[0] === "login" && method === "POST") {
      const username = clean(body.username, 40).toLowerCase();
      const user = username && (await s.get(userKey(username), { type: "json" }));
      await new Promise((r) => setTimeout(r, 300));
      if (!user || !checkPassword(String(body.password || ""), user)) return err("Usuario o contraseña incorrectos", 401);
      if (user.active === false) return err("Cuenta deshabilitada. Contactá al administrador.", 403);
      if (user.role === "taller") {
        const t = await s.get(`talleres/${user.tallerId}`, { type: "json" });
        if (!t || t.active === false) return err("Cuenta deshabilitada. Contactá al administrador.", 403);
      }
      return json({ token: await makeToken(s, user), user: publicUser(user) });
    }

    if (parts[0] === "public" && parts[1] && method === "GET") {
      const doc = await readPublic(s, parts[1].replace(/[^\w-]/g, ""));
      return doc ? json(doc) : err("Orden no encontrada", 404);
    }

    // --- privados ---
    const user = await auth(s, req);
    if (!user) return err("Sesión vencida. Volvé a ingresar.", 401);

    if (parts[0] === "me") return json({ user: publicUser(user) });

    if (parts[0] === "password" && method === "POST") {
      if (!checkPassword(String(body.actual || ""), user)) return err("La contraseña actual no es correcta");
      if (String(body.nueva || "").length < 6) return err("La nueva contraseña debe tener al menos 6 caracteres");
      Object.assign(user, hashPassword(String(body.nueva)));
      await s.setJSON(userKey(user.username), user);
      return json({ ok: true });
    }

    // --- administrador: gestión de talleres ---
    if (parts[0] === "admin") {
      if (user.role !== "admin") return err("No autorizado", 403);
      if (parts[1] === "talleres" && method === "GET") {
        const { blobs } = await s.list({ prefix: "talleres/" });
        const list = await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" })));
        const withCounts = await Promise.all(
          list.filter(Boolean).map(async (t) => {
            const d = await s.get(dataKey(t.id), { type: "json" });
            return { ...t, clientes: d?.clients?.length || 0, ordenes: d?.orders?.length || 0 };
          })
        );
        return json(withCounts.sort((a, b) => a.nombre.localeCompare(b.nombre)));
      }
      if (parts[1] === "talleres" && method === "POST") {
        const nombre = clean(body.nombre, 80);
        const username = clean(body.username, 40).toLowerCase();
        const password = String(body.password || "");
        if (!nombre) return err("Falta el nombre del taller");
        if (!/^[a-z0-9._-]{3,40}$/.test(username)) return err("Usuario inválido (letras, números, . _ -)");
        if (password.length < 6) return err("La contraseña debe tener al menos 6 caracteres");
        if (await s.get(userKey(username))) return err("Ese usuario ya existe");
        const t = { id: uid(6), nombre, username, contacto: clean(body.contacto, 120), active: true, createdAt: now() };
        await s.setJSON(`talleres/${t.id}`, t);
        await s.setJSON(userKey(username), { username, role: "taller", tallerId: t.id, active: true, ...hashPassword(password), createdAt: now() });
        await saveData(s, t.id, { config: defaultConfig(nombre), clients: [], orders: [], seq: 0 });
        return json(t);
      }
      if (parts[1] === "talleres" && parts[2] && method === "PATCH") {
        const t = await s.get(`talleres/${parts[2]}`, { type: "json" });
        if (!t) return err("No existe", 404);
        if (typeof body.active === "boolean") t.active = body.active;
        if (body.contacto != null) t.contacto = clean(body.contacto, 120);
        await s.setJSON(`talleres/${t.id}`, t);
        if (body.password) {
          if (String(body.password).length < 6) return err("La contraseña debe tener al menos 6 caracteres");
          const u = await s.get(userKey(t.username), { type: "json" });
          Object.assign(u, hashPassword(String(body.password)));
          await s.setJSON(userKey(t.username), u);
        }
        return json(t);
      }
      if (parts[1] === "talleres" && parts[2] && method === "DELETE") {
        const t = await s.get(`talleres/${parts[2]}`, { type: "json" });
        if (!t) return err("No existe", 404);
        const d = await s.get(dataKey(t.id), { type: "json" });
        for (const o of d?.orders || []) if (o.publicToken) await s.delete(`pub/${o.publicToken}`);
        await s.delete(dataKey(t.id));
        await s.delete(userKey(t.username));
        await s.delete(`talleres/${t.id}`);
        return json({ ok: true });
      }
      return err("Ruta no encontrada", 404);
    }

    // --- taller ---
    if (user.role !== "taller") return err("Esta sección es para cuentas de taller", 403);
    const tid = user.tallerId;

    if (parts[0] === "data" && method === "GET") return json(await loadData(s, tid));

    if (parts[0] === "config" && method === "PUT") {
      const d = await loadData(s, tid);
      const c = d.config;
      for (const k of ["nombre", "subtitulo", "direcciones", "telefono", "email", "leyenda", "color", "prefijoWhatsapp", "mensajeRecordatorio", "mensajeOrden"]) {
        if (body[k] != null) c[k] = clean(body[k], k.startsWith("mensaje") ? 1000 : 300);
      }
      if (!/^#[0-9a-fA-F]{6}$/.test(c.color)) c.color = "#dc2626";
      c.prefijoWhatsapp = String(c.prefijoWhatsapp).replace(/\D/g, "");
      if (body.diasAvisoDefault != null) c.diasAvisoDefault = Math.round(num(body.diasAvisoDefault)) || 90;
      if (body.kmServiceDefault != null) c.kmServiceDefault = Math.round(num(body.kmServiceDefault)) || 10000;
      if (body.logo != null) {
        const logo = String(body.logo);
        if (logo && (!logo.startsWith("data:image/") || logo.length > 300000)) return err("Logo inválido o muy pesado (máx. ~200 KB)");
        c.logo = logo;
      }
      await saveData(s, tid, d);
      return json(c);
    }

    if (parts[0] === "clients") {
      const d = await loadData(s, tid);
      if (method === "POST") {
        if (!clean(body.nombre)) return err("Falta el nombre");
        const idx = body.id ? d.clients.findIndex((c) => c.id === body.id) : -1;
        const c = sanitizeClient(body, idx >= 0 ? d.clients[idx] : {});
        if (idx >= 0) d.clients[idx] = c; else d.clients.push(c);
        await saveData(s, tid, d);
        return json(c);
      }
      if (parts[1] && parts[2] === "avisado" && method === "POST") {
        const c = d.clients.find((x) => x.id === parts[1]);
        if (!c) return err("Cliente no encontrado", 404);
        c.avisadoAt = body.undo ? null : now();
        await saveData(s, tid, d);
        return json(c);
      }
      if (parts[1] && method === "DELETE") {
        const orders = d.orders.filter((o) => o.clienteId === parts[1]);
        for (const o of orders) if (o.publicToken) await s.delete(`pub/${o.publicToken}`);
        d.orders = d.orders.filter((o) => o.clienteId !== parts[1]);
        d.clients = d.clients.filter((c) => c.id !== parts[1]);
        await saveData(s, tid, d);
        return json({ ok: true });
      }
    }

    if (parts[0] === "orders") {
      const d = await loadData(s, tid);
      if (method === "POST") {
        if (!d.clients.some((c) => c.id === body.clienteId)) return err("Elegí un cliente");
        const idx = body.id ? d.orders.findIndex((o) => o.id === body.id) : -1;
        const prev = idx >= 0 ? d.orders[idx] : {};
        const o = sanitizeOrder(body, prev);
        if (!o.numero) { d.seq = (d.seq || 0) + 1; o.numero = d.seq; }
        if (!o.publicToken) o.publicToken = uid(12);
        if (idx >= 0) d.orders[idx] = o; else d.orders.push(o);
        // Una orden nueva reinicia el aviso del cliente
        const c = d.clients.find((x) => x.id === o.clienteId);
        if (c && idx < 0) c.avisadoAt = null;
        await saveData(s, tid, d);
        await publishOrder(s, tid, o);
        return json(o);
      }
      if (parts[1] && method === "DELETE") {
        const o = d.orders.find((x) => x.id === parts[1]);
        if (o?.publicToken) await s.delete(`pub/${o.publicToken}`);
        d.orders = d.orders.filter((x) => x.id !== parts[1]);
        await saveData(s, tid, d);
        return json({ ok: true });
      }
    }

    return err("Ruta no encontrada", 404);
  } catch (e) {
    console.error(e);
    return err("Error interno: " + e.message, 500);
  }
};
