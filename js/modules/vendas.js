/* ═══════════════════════════════════════════════
   vendas.js — Modais customizados sem Bootstrap
   POST /vendas/ → { operador, itens: [{ item_codigo, quantidade }] }
   GET  /vendas/ → [{ id, operador, data_venda, valor_total,
                      itens: [{ item_codigo, quantidade, valor_unitario, valor_total, descricao }] }]
═══════════════════════════════════════════════ */
import { vendasApi, produtosApi } from "../api.js";
import { formatMoeda, formatData, escapeHtml, emptyState } from "../utils.js";
import { toast, openModal, closeModal } from "../app.js";

let produtos = [];
let itensVenda = [];

export async function renderVendas(container) {
  container.innerHTML = `
    <div class="section-header" style="margin-bottom:20px">
      <span style="font-size:13px;color:var(--text-muted)">Histórico e nova transação</span>
      <button class="btn-primary" id="btnNovaVenda">
        <i class="fa-solid fa-plus"></i> Nova Venda
      </button>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>#ID</th><th>Data/Hora</th><th>Operador</th><th>Itens</th><th>Valor Total</th><th>Detalhe</th></tr>
        </thead>
        <tbody id="bodyVendas">
          <tr><td colspan="6"><div class="loader-screen" style="min-height:180px"><div class="loader-spinner"></div></div></td></tr>
        </tbody>
      </table>
    </div>

    <!-- MODAL CUSTOMIZADO - NOVA VENDA -->
    <div id="modalVenda" class="modal-custom">
      <div class="modal-custom-content modal-custom-lg">
        <div class="modal-custom-header">
          <span class="modal-custom-title">
            <i class="fa-solid fa-cart-plus" style="color:var(--accent);margin-right:8px"></i>
            Nova Venda
          </span>
          <button class="modal-custom-close" id="closeVendaModal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-custom-body">
          <div class="form-group">
            <label class="form-label">Operador *</label>
            <input class="form-control" id="vendaOperador" placeholder="ex: vendedor_carlos">
          </div>
          <hr style="border-color:var(--border);margin:16px 0">
          <label class="form-label">Adicionar Produto</label>
          <div style="display:flex;gap:10px;margin-bottom:18px;align-items:flex-end">
            <div style="flex:1">
              <input class="form-control" id="buscaCodigo" placeholder="Código do item">
            </div>
            <div style="width:90px">
              <input class="form-control" id="buscaQtd" type="number" min="1" value="1">
            </div>
            <button class="btn-primary" id="btnAddItem">
              <i class="fa-solid fa-plus"></i> Add
            </button>
          </div>
          <div id="vendaListaItens"></div>
        </div>
        <div class="modal-custom-footer">
          <button class="btn-outline" id="cancelVendaBtn">Cancelar</button>
          <button class="btn-primary" id="btnFinalizarVenda" disabled>
            <i class="fa-solid fa-check-circle"></i> Finalizar Venda
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL CUSTOMIZADO - DETALHES DA VENDA -->
    <div id="modalDetalheVenda" class="modal-custom">
      <div class="modal-custom-content">
        <div class="modal-custom-header">
          <span class="modal-custom-title">Detalhes da Venda</span>
          <button class="modal-custom-close" id="closeDetalheModal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-custom-body" id="detalheVendaBody"></div>
        <div class="modal-custom-footer">
          <button class="btn-outline" id="closeDetalheFooter">Fechar</button>
        </div>
      </div>
    </div>
  `;

  await Promise.all([carregarVendas(), carregarProdutos()]);

  // Eventos
  document.getElementById("btnNovaVenda").onclick = abrirModalVenda;
  document.getElementById("btnAddItem").onclick = adicionarItem;
  document.getElementById("btnFinalizarVenda").onclick = finalizarVenda;
  document.getElementById("closeVendaModal").onclick = () =>
    closeModal("modalVenda");
  document.getElementById("cancelVendaBtn").onclick = () =>
    closeModal("modalVenda");
  document.getElementById("closeDetalheModal").onclick = () =>
    closeModal("modalDetalheVenda");
  document.getElementById("closeDetalheFooter").onclick = () =>
    closeModal("modalDetalheVenda");

  document.getElementById("buscaCodigo").addEventListener("keydown", (e) => {
    if (e.key === "Enter") adicionarItem();
  });
}

async function carregarVendas() {
  try {
    const res = await vendasApi.listar();
    renderTabela(Array.isArray(res) ? res : []);
  } catch (e) {
    toast("Erro ao carregar vendas: " + e.message, "error");
    document.getElementById(
      "bodyVendas"
    ).innerHTML = `<tr><td colspan="6">${emptyState(
      "fa-triangle-exclamation",
      "Erro ao carregar."
    )}</td></tr>`;
  }
}

async function carregarProdutos() {
  try {
    const res = await produtosApi.listar();
    produtos = Array.isArray(res) ? res : [];
  } catch {
    produtos = [];
  }
}

function renderTabela(lista) {
  const tbody = document.getElementById("bodyVendas");
  if (!tbody) return;

  const sorted = [...lista].sort(
    (a, b) => new Date(b.data_venda || 0) - new Date(a.data_venda || 0)
  );

  if (!sorted.length) {
    tbody.innerHTML = `<tr><td colspan="6">${emptyState(
      "fa-cart-shopping",
      "Nenhuma venda registrada."
    )}</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted
    .map(
      (v) => `
    <tr>
      <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${
        v.id ?? "—"
      }</td>
      <td>${formatData(v.data_venda)}</td>
      <td class="muted">${escapeHtml(v.operador || "—")}</td>
      <td class="muted">${(v.itens || []).length} item(s)</td>
      <td style="font-weight:600;color:var(--success)">${formatMoeda(
        v.valor_total || 0
      )}</td>
      <td>
        <button class="btn-icon" title="Ver detalhes" onclick='window._verDetalhe(${
          v.id
        })'>
          <i class="fa-solid fa-eye"></i>
        </button>
      </td>
    </tr>
  `
    )
    .join("");

  window._vendasCache = sorted;
  window._verDetalhe = (id) => {
    const venda = window._vendasCache.find((x) => x.id === id);
    if (!venda) return;

    const itens = venda.itens || [];
    document.getElementById("detalheVendaBody").innerHTML = `
      <p style="color:var(--text-muted);font-size:12px;margin-bottom:14px">
        <i class="fa-solid fa-clock" style="margin-right:6px"></i>${formatData(
          venda.data_venda
        )}
        &nbsp;|&nbsp; Operador: <strong>${escapeHtml(
          venda.operador || "—"
        )}</strong>
      </p>
      <div class="venda-item-list">
        ${
          itens
            .map(
              (it) => `
          <div class="venda-item-row">
            <span style="font-weight:500">${escapeHtml(
              it.descricao || it.item_codigo
            )}</span>
            <span class="muted" style="font-size:11px">${escapeHtml(
              it.item_codigo
            )}</span>
            <span class="muted">x${it.quantidade}</span>
            <span>${formatMoeda(it.valor_unitario || 0)}</span>
            <span style="font-weight:600;color:var(--success)">${formatMoeda(
              it.valor_total || 0
            )}</span>
          </div>
        `
            )
            .join("") ||
          '<div style="padding:14px;text-align:center;color:var(--text-muted)">Sem itens</div>'
        }
        <div class="venda-item-total">
          <span>Total</span>
          <span>${formatMoeda(venda.valor_total || 0)}</span>
        </div>
      </div>
    `;
    openModal("modalDetalheVenda");
  };
}

function abrirModalVenda() {
  itensVenda = [];
  const operadorInput = document.getElementById("vendaOperador");
  const buscaCodigo = document.getElementById("buscaCodigo");
  const buscaQtd = document.getElementById("buscaQtd");

  if (operadorInput) operadorInput.value = "";
  if (buscaCodigo) buscaCodigo.value = "";
  if (buscaQtd) buscaQtd.value = "1";

  renderCarrinho();
  openModal("modalVenda");
  setTimeout(() => document.getElementById("buscaCodigo")?.focus(), 100);
}

function adicionarItem() {
  const codigo = document.getElementById("buscaCodigo").value.trim();
  const qtd = parseInt(document.getElementById("buscaQtd").value) || 1;

  if (!codigo) return toast("Digite o código do item.", "error");

  const produto = produtos.find(
    (p) =>
      p.codigo?.toLowerCase() === codigo.toLowerCase() ||
      p.descricao?.toLowerCase().includes(codigo.toLowerCase())
  );

  if (!produto) return toast(`Item "${codigo}" não encontrado.`, "error");

  const existente = itensVenda.find((i) => i.item_codigo === produto.codigo);
  if (existente) {
    existente.quantidade += qtd;
  } else {
    itensVenda.push({
      item_codigo: produto.codigo,
      descricao: produto.descricao,
      valor: produto.valor || 0,
      quantidade: qtd,
    });
  }

  document.getElementById("buscaCodigo").value = "";
  document.getElementById("buscaQtd").value = "1";
  document.getElementById("buscaCodigo").focus();
  renderCarrinho();
  toast(`${produto.descricao} adicionado.`, "info");
}

function renderCarrinho() {
  const el = document.getElementById("vendaListaItens");
  const btn = document.getElementById("btnFinalizarVenda");
  if (!el) return;

  if (!itensVenda.length) {
    el.innerHTML = `
      <div style="background:var(--bg-surface);border:1px dashed var(--border);border-radius:10px;padding:28px;text-align:center;color:var(--text-muted);font-size:13px">
        <i class="fa-solid fa-cart-shopping" style="font-size:24px;display:block;margin-bottom:8px"></i>
        Adicione itens à venda
      </div>`;
    if (btn) btn.disabled = true;
    return;
  }

  const total = itensVenda.reduce((s, i) => s + i.valor * i.quantidade, 0);

  el.innerHTML = `
    <div class="venda-item-list">
      ${itensVenda
        .map(
          (it, idx) => `
        <div class="venda-item-row">
          <div>
            <div style="font-weight:500;font-size:13px">${escapeHtml(
              it.descricao
            )}</div>
            <div style="font-size:11px;color:var(--text-muted)">${escapeHtml(
              it.item_codigo
            )}</div>
          </div>
          <span style="color:var(--text-muted);font-size:12px">${formatMoeda(
            it.valor
          )}/un</span>
          <input type="number" min="1" value="${it.quantidade}"
            style="width:60px;background:var(--bg-input);border:1px solid var(--border);border-radius:6px;padding:4px 8px;color:var(--text-primary);font-size:13px;text-align:center"
            onchange="window._updQtd(${idx}, this.value)">
          <span style="font-weight:600;color:var(--success)">${formatMoeda(
            it.valor * it.quantidade
          )}</span>
          <button class="btn-icon danger" onclick="window._remItem(${idx})">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      `
        )
        .join("")}
      <div class="venda-item-total">
        <span>Total da Venda</span>
        <span>${formatMoeda(total)}</span>
      </div>
    </div>
  `;

  if (btn) btn.disabled = false;

  window._remItem = (idx) => {
    itensVenda.splice(idx, 1);
    renderCarrinho();
  };

  window._updQtd = (idx, val) => {
    const n = parseInt(val);
    if (n > 0) {
      itensVenda[idx].quantidade = n;
      renderCarrinho();
    }
  };
}

async function finalizarVenda() {
  const operador = document.getElementById("vendaOperador").value.trim();
  if (!operador) return toast("Informe o nome do operador.", "error");
  if (!itensVenda.length) return toast("Adicione ao menos um item.", "error");

  const payload = {
    operador,
    itens: itensVenda.map((i) => ({
      item_codigo: i.item_codigo,
      quantidade: i.quantidade,
    })),
  };

  const btn = document.getElementById("btnFinalizarVenda");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processando...';

  try {
    await vendasApi.criar(payload);
    toast("Venda finalizada com sucesso!", "success");
    closeModal("modalVenda");
    await carregarVendas();
  } catch (e) {
    toast("Erro: " + e.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-check-circle"></i> Finalizar Venda';
  }
}
