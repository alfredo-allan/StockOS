/* ═══════════════════════════════════════════════
   relatorios.js — campos ajustados para o backend real
   /estoque/baixo  → { produtos: [{ codigo, descricao, quantidade_atual, ... }] }
   /estoque/alto   → { produtos: [{ codigo, descricao, quantidade_atual, ... }] }
   /estoque_log/semanal → { resumo: { total_entradas, total_saidas, total_vendas } }
   /estoque_log/movimentacoes → { movimentacoes: [] }
═══════════════════════════════════════════════ */
import { relatoriosApi, logsApi } from "../api.js";
import {
  formatMoeda,
  formatData,
  escapeHtml,
  badge,
  emptyState,
} from "../utils.js";
import { toast } from "../app.js";

export async function renderRelatorios(container) {
  container.innerHTML = `
    <div class="tab-bar" id="relTabBar">
      <button class="tab-btn active" data-tab="baixo">
        <i class="fa-solid fa-arrow-trend-down" style="margin-right:5px;color:var(--danger)"></i>Estoque Baixo
      </button>
      <button class="tab-btn" data-tab="alto">
        <i class="fa-solid fa-arrow-trend-up" style="margin-right:5px;color:var(--warning)"></i>Estoque Alto
      </button>
      <button class="tab-btn" data-tab="semanal">
        <i class="fa-solid fa-calendar-week" style="margin-right:5px;color:var(--accent)"></i>Semanal
      </button>
      <button class="tab-btn" data-tab="movimentacoes">
        <i class="fa-solid fa-right-left" style="margin-right:5px;color:var(--info)"></i>Movimentações
      </button>
    </div>
    <div id="relConteudo">
      <div class="loader-screen"><div class="loader-spinner"></div></div>
    </div>
  `;

  document.querySelectorAll("#relTabBar .tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll("#relTabBar .tab-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      carregarTab(btn.dataset.tab);
    });
  });

  carregarTab("baixo");
}

async function carregarTab(tab) {
  const conteudo = document.getElementById("relConteudo");
  if (!conteudo) return;
  conteudo.innerHTML = `<div class="loader-screen"><div class="loader-spinner"></div></div>`;

  try {
    switch (tab) {
      case "baixo":
        return renderEstoqueBaixo(conteudo);
      case "alto":
        return renderEstoqueAlto(conteudo);
      case "semanal":
        return renderSemanal(conteudo);
      case "movimentacoes":
        return renderMovimentacoes(conteudo);
    }
  } catch (e) {
    toast("Erro ao carregar relatório: " + e.message, "error");
    conteudo.innerHTML = emptyState(
      "fa-triangle-exclamation",
      "Erro ao carregar relatório."
    );
  }
}

async function renderEstoqueBaixo(container) {
  // Response: { relatorio, limite, total_produtos_abaixo, produtos[], timestamp }
  // produto: { id, codigo, descricao, quantidade_atual, limite, categoria, localizacao }
  const res = await relatoriosApi.estoqueBaixo(5);
  const lista = res?.produtos || [];
  const total = res?.total_produtos_abaixo ?? lista.length;
  const limite = res?.limite ?? 5;

  if (!lista.length) {
    container.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;padding:12px 16px;background:var(--success-dim);border:1px solid var(--success);border-radius:10px;color:var(--success);font-size:13px;margin-bottom:16px">
        <i class="fa-solid fa-circle-check"></i>
        <span>Nenhum produto abaixo do limite de <strong>${limite}</strong> unidades.</span>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;padding:12px 16px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:10px;color:var(--danger);font-size:13px">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <span><strong>${total}</strong> produto(s) com estoque abaixo de <strong>${limite}</strong> unidades</span>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Código</th><th>Descrição</th><th>Categoria</th><th>Localização</th><th>Qtd. Atual</th><th>Limite</th></tr>
        </thead>
        <tbody>
          ${lista
            .map(
              (p) => `
            <tr>
              <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${escapeHtml(
                p.codigo
              )}</td>
              <td style="font-weight:500">${escapeHtml(p.descricao)}</td>
              <td class="muted">${escapeHtml(p.categoria || "N/A")}</td>
              <td class="muted">${escapeHtml(p.localizacao || "N/A")}</td>
              <td style="font-weight:700;color:${
                p.quantidade_atual <= 0 ? "var(--danger)" : "var(--warning)"
              }">
                ${p.quantidade_atual}
              </td>
              <td class="muted">${p.limite}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>`;
}

async function renderEstoqueAlto(container) {
  // Response: { relatorio, limite, total_produtos_acima, produtos[], timestamp }
  const res = await relatoriosApi.estoqueAlto(50);
  const lista = res?.produtos || [];
  const total = res?.total_produtos_acima ?? lista.length;
  const limite = res?.limite ?? 50;

  if (!lista.length) {
    container.innerHTML = `
      <div style="padding:12px 16px;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;color:var(--text-muted);font-size:13px">
        <i class="fa-solid fa-circle-info" style="margin-right:6px"></i>
        Nenhum produto acima de <strong>${limite}</strong> unidades.
      </div>`;
    return;
  }

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;padding:12px 16px;background:var(--warning-dim);border:1px solid var(--warning);border-radius:10px;color:var(--warning);font-size:13px">
      <i class="fa-solid fa-circle-info"></i>
      <span><strong>${total}</strong> produto(s) acima de <strong>${limite}</strong> unidades</span>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Código</th><th>Descrição</th><th>Categoria</th><th>Localização</th><th>Qtd. Atual</th><th>Limite</th></tr>
        </thead>
        <tbody>
          ${lista
            .map(
              (p) => `
            <tr>
              <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${escapeHtml(
                p.codigo
              )}</td>
              <td style="font-weight:500">${escapeHtml(p.descricao)}</td>
              <td class="muted">${escapeHtml(p.categoria || "N/A")}</td>
              <td class="muted">${escapeHtml(p.localizacao || "N/A")}</td>
              <td style="font-weight:700;color:var(--warning)">${
                p.quantidade_atual
              }</td>
              <td class="muted">${p.limite}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>`;
}

async function renderSemanal(container) {
  // Response: { relatorio, periodo, resumo: { total_entradas, total_saidas, total_vendas, saldo_estoque }, total_movimentacoes }
  const res = await relatoriosApi.semanal();
  const resumo = res?.resumo || {};
  const periodo = res?.periodo || {};

  container.innerHTML = `
    ${
      periodo.inicio
        ? `
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:18px;padding:10px 14px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px">
        <i class="fa-solid fa-calendar" style="margin-right:6px;color:var(--accent)"></i>
        Período: <strong>${formatData(
          periodo.inicio
        )}</strong> até <strong>${formatData(periodo.fim)}</strong>
        (${periodo.dias ?? "7"} dias)
      </div>`
        : ""
    }

    <div class="kpi-grid" style="margin-bottom:22px">
      ${[
        {
          icon: "fa-arrow-down",
          label: "Total Entradas",
          value: resumo.total_entradas ?? 0,
          accent: "var(--success)",
          dim: "var(--success-dim)",
        },
        {
          icon: "fa-arrow-up",
          label: "Total Saídas",
          value: resumo.total_saidas ?? 0,
          accent: "var(--danger)",
          dim: "var(--danger-dim)",
        },
        {
          icon: "fa-cart-shopping",
          label: "Total Vendas (qtd.)",
          value: resumo.total_vendas ?? 0,
          accent: "var(--warning)",
          dim: "var(--warning-dim)",
        },
        {
          icon: "fa-scale-balanced",
          label: "Saldo do Período",
          value: resumo.saldo_estoque ?? 0,
          accent: "var(--accent)",
          dim: "var(--accent-dim)",
        },
      ]
        .map(
          (k) => `
        <div class="kpi-card" style="--kpi-accent:${k.accent};--kpi-dim:${k.dim}">
          <div class="kpi-icon"><i class="fa-solid ${k.icon}"></i></div>
          <div class="kpi-label">${k.label}</div>
          <div class="kpi-value">${k.value}</div>
        </div>`
        )
        .join("")}
    </div>

    <div style="font-size:12px;color:var(--text-muted);text-align:center">
      Total de movimentações no período: <strong style="color:var(--text-primary)">${
        res?.total_movimentacoes ?? 0
      }</strong>
    </div>`;
}

async function renderMovimentacoes(container) {
  // Response: { relatorio, total_registros, movimentacoes[], timestamp }
  // movimentacao: { id, tipo_movimento, quantidade_alterada, quantidade_anterior,
  //                 quantidade_nova, operador, observacao, data_operacao, estoque_id }
  const res = await relatoriosApi.movimentacoes();
  const lista = res?.movimentacoes || [];

  if (!lista.length) {
    container.innerHTML = emptyState(
      "fa-clock-rotate-left",
      "Nenhuma movimentação registrada."
    );
    return;
  }

  container.innerHTML = `
    <div style="font-size:12px;color:var(--text-muted);margin-bottom:14px">
      ${res?.total_registros ?? lista.length} registros encontrados
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Data/Hora</th><th>Tipo</th><th>Qtd. Alterada</th><th>Anterior</th><th>Nova</th><th>Operador</th><th>Observação</th></tr>
        </thead>
        <tbody>
          ${lista
            .map((l) => {
              const tipo = (l.tipo_movimento || "").toUpperCase();
              const isEntrada = tipo === "ENTRADA";
              const corQtd = isEntrada ? "var(--success)" : "var(--danger)";
              const prefix = l.quantidade_alterada > 0 ? "+" : "";
              const bdgClass = isEntrada
                ? "success"
                : tipo === "VENDA"
                ? "info"
                : "danger";
              return `
            <tr>
              <td style="font-size:12px;white-space:nowrap">${formatData(
                l.data_operacao
              )}</td>
              <td>${badge(bdgClass, tipo)}</td>
              <td style="font-weight:700;color:${corQtd}">${prefix}${
                l.quantidade_alterada ?? "—"
              }</td>
              <td class="muted">${l.quantidade_anterior ?? "—"}</td>
              <td class="muted">${l.quantidade_nova ?? "—"}</td>
              <td class="muted">${escapeHtml(l.operador || "—")}</td>
              <td style="font-size:11px;color:var(--text-muted)">${escapeHtml(
                l.observacao || "—"
              )}</td>
            </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>`;
}
