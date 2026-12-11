// Render de la Orden de Trabajo (se usa en el sistema y en la página pública)
window.OT = (() => {
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => {
    const v = Number(n || 0);
    const dec = Number.isInteger(v) ? 0 : 2;
    return "$ " + v.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };
  const kmf = (n) => (n ? Number(n).toLocaleString("es-AR") + " km" : "—");
  const fdate = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
  const addDays = (iso, d) => {
    const x = new Date(iso + "T12:00:00");
    x.setDate(x.getDate() + Number(d || 0));
    return x.toISOString().slice(0, 10);
  };

  function render({ taller = {}, cliente = {}, order = {} }) {
    const color = /^#[0-9a-f]{6}$/i.test(taller.color || "") ? taller.color : "#dc2626";
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    const soft = `rgb(${rgb.map((v) => Math.round(v * 0.12 + 255 * 0.88)).join(",")})`;
    const dirs = String(taller.direcciones || "").split(/\n|;/).map((x) => x.trim()).filter(Boolean);
    const items = order.items || [];
    const nro = "OT-" + String(order.numero || 0).padStart(5, "0");
    const proxFecha = order.diasAviso ? fdate(addDays(order.fecha, order.diasAviso)) : "";
    return `
<div class="ot" style="--ot:${color};--ot-soft:${soft}">
  <div class="ot-bar"></div>
  <div class="ot-head">
    <div class="ot-brand">
      ${taller.logo ? `<img class="ot-logo" src="${esc(taller.logo)}" alt="">` : `<div class="ot-logo ot-logo-ph">${esc((taller.nombre || "T").slice(0, 2).toUpperCase())}</div>`}
      <div>
        <div class="ot-name">${esc(taller.nombre)}</div>
        <div class="ot-kind">ORDEN DE TRABAJO / COMPROBANTE DE SERVICIO</div>
        ${taller.subtitulo ? `<div class="ot-sub">${esc(taller.subtitulo)}</div>` : ""}
        ${dirs.map((d) => `<div class="ot-small">• ${esc(d)}</div>`).join("")}
        ${taller.telefono || taller.email ? `<div class="ot-small">${esc([taller.telefono, taller.email].filter(Boolean).join(" • "))}</div>` : ""}
        ${taller.leyenda ? `<div class="ot-small ot-it">${esc(taller.leyenda)}</div>` : ""}
      </div>
    </div>
    <div class="ot-box">
      <div class="ot-nro">ORDEN DE TRABAJO</div>
      <div class="ot-nro-big">#${nro}</div>
      <div class="ot-small">Fecha: <b>${fdate(order.fecha)}</b></div>
      <div class="ot-pill">${esc(order.estado || "Finalizado").toUpperCase()}</div>
    </div>
  </div>

  <div class="ot-grid">
    <div>
      <div class="ot-label">CLIENTE</div>
      <div class="ot-val">${esc([cliente.nombre, cliente.apellido].filter(Boolean).join(" "))}</div>
      ${cliente.telefono ? `<div class="ot-small">Tel / WhatsApp: ${esc(cliente.telefono)}</div>` : ""}
    </div>
    <div>
      <div class="ot-label">VEHÍCULO</div>
      <div class="ot-val">${esc(cliente.vehiculo || "—")}${cliente.anio ? ` (${esc(cliente.anio)})` : ""}</div>
      <div class="ot-row">
        ${cliente.patente ? `<span class="ot-plate">Patente: ${esc(cliente.patente)}</span>` : ""}
        <span class="ot-mono">KM actual: ${kmf(order.km)}</span>
      </div>
    </div>
  </div>

  <div class="ot-info">
    <div><div class="ot-label">FILTROS / REVISIÓN</div><div class="ot-small">${esc(order.filtros || "—")}</div></div>
    <div><div class="ot-label">PRÓXIMO SERVICE SUGERIDO</div><div class="ot-red">${order.proximoKm ? kmf(order.proximoKm) : "—"}${proxFecha ? ` <span class="ot-muted">o el ${proxFecha}</span>` : ""}</div></div>
  </div>

  <table class="ot-table">
    <thead><tr><th>CANT.</th><th>CÓDIGO</th><th>DESCRIPCIÓN DEL TRABAJO, REPUESTO O INSUMO</th><th class="r">P. UNITARIO</th><th class="r">TOTAL</th></tr></thead>
    <tbody>
      ${items.length ? items.map((i) => `<tr><td>${esc(i.cant)}</td><td class="ot-mono ot-muted">${esc(i.codigo)}</td><td>${esc(i.desc)}</td><td class="r ot-mono">${money(i.precio)}</td><td class="r ot-mono"><b>${money(i.cant * i.precio)}</b></td></tr>`).join("") : `<tr><td colspan="5" class="ot-muted">Sin ítems</td></tr>`}
    </tbody>
  </table>

  <div class="ot-total">
    <div class="ot-small">${order.medioPago ? `<b>Medio de pago:</b> ${esc(order.medioPago)}` : ""}</div>
    <div class="ot-total-box"><span>TOTAL DE LA ORDEN:</span><b>${money(order.total)}</b></div>
  </div>
  ${order.observaciones ? `<div class="ot-obs"><div class="ot-label">OBSERVACIONES</div><div class="ot-small">${esc(order.observaciones).replace(/\n/g, "<br>")}</div></div>` : ""}

  <div class="ot-signs">
    <div><div class="ot-line"></div><b>FIRMA MECÁNICO RESPONSABLE</b><span>${esc(order.mecanico || "")}</span></div>
    <div><div class="ot-line"></div><b>CONFORME DEL CLIENTE / RETIRO</b><span>${esc(cliente.nombre || "")}</span></div>
  </div>
  <div class="ot-foot">${esc(taller.nombre)} • Comprobante de Servicio y Mantenimiento Automotor • Documento no válido como factura</div>
</div>`;
  }

  async function toPdfBlob(el) {
    // Se clona el documento en un contenedor fijo arriba a la izquierda para que no salga cortado
    const holder = document.createElement("div");
    holder.style.cssText = "position:fixed;left:0;top:0;width:748px;z-index:-1;pointer-events:none;background:#fff";
    const clone = el.cloneNode(true);
    clone.style.zoom = "1";
    clone.style.margin = "0";
    clone.style.width = "748px";
    clone.style.maxWidth = "none";
    holder.appendChild(clone);
    document.body.appendChild(holder);
    const opt = {
      margin: [6, 6, 6, 6],
      image: { type: "jpeg", quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: 0 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["avoid-all"] },
    };
    try {
      return await html2pdf().set(opt).from(clone).outputPdf("blob");
    } finally {
      holder.remove();
    }
  }

  function fileName(cliente, order) {
    const base = `Orden ${String(order.numero || 0).padStart(5, "0")} ${cliente.patente || cliente.apellido || ""}`.trim();
    return base.replace(/[^\w\s-]/g, "").replace(/\s+/g, " ") + ".pdf";
  }

  async function download(el, cliente, order) {
    const blob = await toPdfBlob(el);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName(cliente, order);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // En celulares: abre el menú "Compartir" con el PDF adjunto (WhatsApp incluido)
  async function share(el, cliente, order, text) {
    const blob = await toPdfBlob(el);
    const file = new File([blob], fileName(cliente, order), { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return true;
    }
    return false;
  }

  return { render, download, share, esc, money, fdate, addDays, kmf };
})();
