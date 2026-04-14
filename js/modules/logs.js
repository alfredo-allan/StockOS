/* ═══════════════════════════════════════════════
   logs.js — campos do backend real
   GET /estoque_log/  → array de:
   { id, data_operacao, estoque_id, quantidade_alterada,
     tipo_movimento, quantidade_anterior, quantidade_nova,
     operador, observacao, item_codigo }
   tipo_movimento: "ENTRADA" | "SAIDA" | "VENDA" | "EXCLUSAO"
═══════════════════════════════════════════════ */
import { logsApi } from "../api.js";
import { formatData, escapeHtml, emptyState } from "../utils.js";
import { toast } from "../app.js";

let todosLogs = [];

export async function renderLogs(container) {
  container.innerHTML = `
    <div class="section-header" style="margin-bottom:20px">
      <div class="search-bar" style="flex:1;max-width:320px">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input class="form-control" id="searchLogs" placeholder="Filtrar por operador, item...">
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <select class="form-control" id="filtroTipoLog" style="width:150px">
          <option value="">Todos os tipos</option>
          <option value="ENTRADA">Entrada</option>
          <option value="SAIDA">Saída</option>
          <option value="VENDA">Venda</option>
          <option value="EXCLUSAO">Exclusão</option>
        </select>
        <button class="btn-outline" id="btnRefreshLogs" title="Atualizar">
          <i class="fa-solid fa-rotate-right"></i>
        </button>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>#ID</th>
            <th>Data/Hora</th>
            <th>Tipo</th>
            <th>Item (código)</th>
            <th>Qtd. Alterada</th>
            <th>Anterior → Nova</th>
            <th>Operador</th>
            <th>Observação</th>
          </tr>
        </thead>
        <tbody id="bodyLogs">
          <tr><td colspan="8">
            <div class="loader-screen" style="min-height:180px"><div class="loader-spinner"></div></div>
          </td></tr>
        </tbody>
      </table>
    </div>
  `;

  await carregarLogs();

  document.getElementById("btnRefreshLogs").onclick = carregarLogs;
  document
    .getElementById("searchLogs")
    .addEventListener("input", aplicarFiltros);
  document
    .getElementById("filtroTipoLog")
    .addEventListener("change", aplicarFiltros);
}

async function carregarLogs() {
  try {
    // GET /estoque_log/ → array direto
    const res = await logsApi.listar();
    todosLogs = Array.isArray(res) ? res : [];
    renderTabela(todosLogs);
  } catch (e) {
    toast("Erro ao carregar logs: " + e.message, "error");
    document.getElementById(
      "bodyLogs"
    ).innerHTML = `<tr><td colspan="8">${emptyState(
      "fa-triangle-exclamation",
      "Erro ao carregar logs. Verifique a API."
    )}</td></tr>`;
  }
}

function aplicarFiltros() {
  const termo = (
    document.getElementById("searchLogs")?.value || ""
  ).toLowerCase();
  const tipo = document.getElementById("filtroTipoLog")?.value || "";

  let lista = todosLogs;
  if (tipo) lista = lista.filter((l) => (l.tipo_movimento || "") === tipo);
  if (termo)
    lista = lista.filter(
      (l) =>
        (l.operador || "").toLowerCase().includes(termo) ||
        (l.item_codigo || "").toLowerCase().includes(termo) ||
        (l.observacao || "").toLowerCase().includes(termo)
    );
  renderTabela(lista);
}

// Mapa de cores e ícones por tipo_movimento
const TIPO_CONFIG = {
  ENTRADA: {
    cls: "badge-success",
    icon: "fa-arrow-down",
    cor: "var(--success)",
  },
  SAIDA: { cls: "badge-danger", icon: "fa-arrow-up", cor: "var(--danger)" },
  VENDA: { cls: "badge-info", icon: "fa-cart-shopping", cor: "var(--info)" },
  EXCLUSAO: { cls: "badge-warning", icon: "fa-trash", cor: "var(--warning)" },
};

function renderTabela(lista) {
  const tbody = document.getElementById("bodyLogs");
  if (!tbody) return;

  if (!lista?.length) {
    tbody.innerHTML = `<tr><td colspan="8">${emptyState(
      "fa-clock-rotate-left",
      "Nenhum log encontrado."
    )}</td></tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map((l) => {
      const tipo = (l.tipo_movimento || "ENTRADA").toUpperCase();
      const cfg = TIPO_CONFIG[tipo] || TIPO_CONFIG.ENTRADA;
      const qtd = l.quantidade_alterada ?? 0;
      const prefix = qtd > 0 ? "+" : "";

      return `
    <tr>
      <td style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted)">${
        l.id ?? "—"
      }</td>
      <td style="font-size:12px;white-space:nowrap">${formatData(
        l.data_operacao
      )}</td>
      <td>
        <span class="badge ${cfg.cls}">
          <i class="fa-solid ${cfg.icon}"></i> ${tipo}
        </span>
      </td>
      <td style="font-family:var(--font-mono);font-size:12px;font-weight:500">
        ${escapeHtml(l.item_codigo || "—")}
      </td>
      <td style="font-weight:700;color:${cfg.cor}">${prefix}${qtd}</td>
      <td style="font-size:12px;color:var(--text-muted)">
        ${l.quantidade_anterior ?? "—"} → ${l.quantidade_nova ?? "—"}
      </td>
      <td class="muted">${escapeHtml(l.operador || "—")}</td>
      <td style="font-size:11px;color:var(--text-muted);max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"
          title="${escapeHtml(l.observacao || "")}">
        ${escapeHtml(l.observacao || "—")}
      </td>
    </tr>`;
    })
    .join("");
}
