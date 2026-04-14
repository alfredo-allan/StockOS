/* ═══════════════════════════════════════════════
   dashboard.js — ajustado para campos reais do backend
   /items/  → [{ id, codigo, descricao, valor }]
   /vendas/ → [{ id, operador, data_venda, valor_total, itens[] }]
   /estoque_log/ → [{ tipo_movimento, quantidade_alterada, data_operacao, ... }]
═══════════════════════════════════════════════ */
import { dashboardApi, vendasApi } from "../api.js";
import { formatMoeda, formatData } from "../utils.js";
import { toast } from "../app.js";

let chartMovim = null;
let chartVendas = null;

export async function renderDashboard(container) {
  container.innerHTML = `
    <div class="kpi-grid" id="kpiGrid">
      ${[...Array(4)]
        .map(
          () => `
        <div class="kpi-card">
          <div class="kpi-icon"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
          <div class="kpi-label">Carregando...</div>
          <div class="kpi-value">—</div>
        </div>`
        )
        .join("")}
    </div>

    <div class="chart-grid">
      <div class="chart-card">
        <div class="card-title">
          <i class="fa-solid fa-arrow-trend-up" style="margin-right:6px;color:var(--accent)"></i>
          Movimentações Semanais
        </div>
        <canvas id="chartMovim"></canvas>
      </div>
      <div class="chart-card">
        <div class="card-title">
          <i class="fa-solid fa-star" style="margin-right:6px;color:var(--warning)"></i>
          Distribuição por Tipo de Mov.
        </div>
        <canvas id="chartVendas"></canvas>
      </div>
    </div>

    <div class="section-header">
      <span class="section-title">Últimas Vendas</span>
      <button class="btn-outline" id="btnVerVendas">
        Ver todas <i class="fa-solid fa-arrow-right"></i>
      </button>
    </div>
    <div class="table-wrap" id="recentVendasWrap">
      <div class="loader-screen" style="min-height:120px"><div class="loader-spinner"></div></div>
    </div>
  `;

  document.getElementById("btnVerVendas").onclick = () =>
    document.querySelector('[data-view="vendas"]')?.click();

  try {
    const resumo = await dashboardApi.resumo();
    renderKPIs(resumo);
    renderChartMovimentacoes(resumo.semanal);
    renderChartTipos(resumo._raw?.logs || []);
    renderRecentVendas(resumo._raw?.vendas || []);
  } catch (e) {
    toast("Erro ao carregar dashboard: " + e.message, "error");
  }
}

function renderKPIs(resumo) {
  const kpis = [
    {
      icon: "fa-boxes-stacked",
      label: "Produtos Cadastrados",
      value: resumo.total_produtos ?? "—",
      sub: "itens no sistema",
      accent: "var(--accent)",
      dim: "var(--accent-dim)",
    },
    {
      icon: "fa-cart-shopping",
      label: "Vendas Hoje",
      value: resumo.vendas_hoje ?? 0,
      sub: "transações no dia",
      accent: "var(--warning)",
      dim: "var(--warning-dim)",
    },
    {
      icon: "fa-chart-line",
      label: "Total de Vendas",
      value: resumo.total_vendas ?? 0,
      sub: "histórico completo",
      accent: "var(--info)",
      dim: "var(--info-dim)",
    },
    {
      icon: "fa-right-left",
      label: "Movimentações na Semana",
      value:
        (resumo.semanal?.entradas?.reduce((a, b) => a + b, 0) ?? 0) +
        (resumo.semanal?.saidas?.reduce((a, b) => a + b, 0) ?? 0),
      sub: "entradas + saídas",
      accent: "var(--success)",
      dim: "var(--success-dim)",
    },
  ];

  document.getElementById("kpiGrid").innerHTML = kpis
    .map(
      (k) => `
    <div class="kpi-card" style="--kpi-accent:${k.accent};--kpi-dim:${k.dim}">
      <div class="kpi-icon"><i class="fa-solid ${k.icon}"></i></div>
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-sub">${k.sub}</div>
    </div>`
    )
    .join("");
}

function renderChartMovimentacoes(semanal) {
  const ctx = document.getElementById("chartMovim");
  if (!ctx) return;
  if (chartMovim) chartMovim.destroy();

  chartMovim = new Chart(ctx, {
    type: "bar",
    data: {
      labels: semanal?.labels || [
        "Dom",
        "Seg",
        "Ter",
        "Qua",
        "Qui",
        "Sex",
        "Sáb",
      ],
      datasets: [
        {
          label: "Entradas",
          data: semanal?.entradas || Array(7).fill(0),
          backgroundColor: "rgba(46,204,113,0.5)",
          borderColor: "#2ecc71",
          borderWidth: 1.5,
          borderRadius: 5,
        },
        {
          label: "Saídas/Vendas",
          data: semanal?.saidas || Array(7).fill(0),
          backgroundColor: "rgba(231,76,60,0.45)",
          borderColor: "#e74c3c",
          borderWidth: 1.5,
          borderRadius: 5,
        },
      ],
    },
    options: chartOpts(true),
  });
}

function renderChartTipos(logs) {
  const ctx = document.getElementById("chartVendas");
  if (!ctx) return;
  if (chartVendas) chartVendas.destroy();

  // Agrupa por tipo_movimento
  const contagem = { ENTRADA: 0, SAIDA: 0, VENDA: 0, EXCLUSAO: 0 };
  logs.forEach((l) => {
    const t = (l.tipo_movimento || "").toUpperCase();
    if (contagem[t] !== undefined)
      contagem[t] += Math.abs(l.quantidade_alterada || 0);
  });

  const labels = Object.keys(contagem).filter((k) => contagem[k] > 0);
  const data = labels.map((k) => contagem[k]);

  if (!labels.length) {
    ctx.parentElement.innerHTML +=
      '<p style="text-align:center;color:var(--text-muted);font-size:12px;margin-top:8px">Sem dados de movimentação</p>';
    return;
  }

  chartVendas = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: ["#2ecc71", "#e74c3c", "#3498db", "#f39c12"],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      ...chartOpts(false),
      cutout: "65%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#8a91a8",
            boxWidth: 10,
            padding: 14,
            font: { size: 11 },
          },
        },
      },
    },
  });
}

function renderRecentVendas(vendas) {
  const wrap = document.getElementById("recentVendasWrap");
  if (!wrap) return;

  // vendas: [{ id, operador, data_venda, valor_total, itens: [{ item_codigo, quantidade, valor_unitario, valor_total, descricao }] }]
  const recentes = [...vendas]
    .sort((a, b) => new Date(b.data_venda || 0) - new Date(a.data_venda || 0))
    .slice(0, 8);

  if (!recentes.length) {
    wrap.innerHTML = `<div class="empty-state"><i class="fa-solid fa-cart-shopping"></i><p>Nenhuma venda registrada.</p></div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr><th>#ID</th><th>Data/Hora</th><th>Operador</th><th>Itens</th><th>Valor Total</th></tr>
      </thead>
      <tbody>
        ${recentes
          .map(
            (v) => `
          <tr>
            <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${
              v.id ?? "—"
            }</td>
            <td>${formatData(v.data_venda)}</td>
            <td class="muted">${v.operador || "—"}</td>
            <td class="muted">${(v.itens || []).length} item(s)</td>
            <td style="font-weight:600;color:var(--success)">${formatMoeda(
              v.valor_total || 0
            )}</td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

function chartOpts(hasScales = true) {
  const base = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: {
        labels: {
          color: "#8a91a8",
          font: { size: 11 },
          boxWidth: 10,
          padding: 14,
        },
      },
      tooltip: {
        backgroundColor: "#181c27",
        borderColor: "rgba(255,255,255,0.07)",
        borderWidth: 1,
        titleColor: "#eef0f6",
        bodyColor: "#8a91a8",
        padding: 10,
        cornerRadius: 8,
      },
    },
  };

  if (hasScales) {
    base.scales = {
      x: {
        grid: { color: "rgba(255,255,255,0.04)" },
        ticks: { color: "#4f556b", font: { size: 11 } },
      },
      y: {
        grid: { color: "rgba(255,255,255,0.04)" },
        ticks: { color: "#4f556b", font: { size: 11 } },
      },
    };
  }
  return base;
}
