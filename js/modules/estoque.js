/* ═══════════════════════════════════════════════
   estoque.js — Modais customizados sem Bootstrap
   POST /estoque           entrada
   DELETE /estoque/{id}    saída
   GET  /estoque/          listar
═══════════════════════════════════════════════ */
import { estoqueApi, produtosApi } from "../api.js";
import { formatMoeda, escapeHtml, emptyState } from "../utils.js";
import { toast, openModal, closeModal } from "../app.js";

let estoqueList = [];
let produtosList = [];

export async function renderEstoque(container) {
  container.innerHTML = `
    <div class="section-header" style="margin-bottom:20px">
      <span style="font-size:13px;color:var(--text-muted)">Gerencie entradas e saídas de estoque</span>
      <div style="display:flex;gap:10px">
        <button class="btn-success" id="btnEntrada">
          <i class="fa-solid fa-arrow-down"></i> Entrada
        </button>
        <button class="btn-danger" id="btnSaida">
          <i class="fa-solid fa-arrow-up"></i> Saída
        </button>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>#ID</th><th>Código Item</th><th>Descrição</th>
            <th>Saldo</th><th>Valor Unit.</th><th>Operador</th><th>Ações</th>
          </tr>
        </thead>
        <tbody id="bodyEstoque">
          <tr><td colspan="7"><div class="loader-screen" style="min-height:180px"><div class="loader-spinner"></div></div></td></tr>
        </tbody>
      </table>
    </div>

    <!-- MODAL CUSTOMIZADO - ENTRADA -->
    <div id="modalEntrada" class="modal-custom">
      <div class="modal-custom-content">
        <div class="modal-custom-header">
          <span class="modal-custom-title">
            <i class="fa-solid fa-arrow-down" style="color:var(--success);margin-right:8px"></i>
            Registrar Entrada
          </span>
          <button class="modal-custom-close" id="closeEntradaModal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-custom-body">
          <div class="form-group">
            <label class="form-label">Produto (item_codigo) *</label>
            <select class="form-control" id="entradaItemCodigo"></select>
          </div>
          <div class="form-group">
            <label class="form-label">Quantidade *</label>
            <input class="form-control" id="entradaQtd" type="number" min="1" placeholder="0">
          </div>
          <div class="form-group">
            <label class="form-label">Operador</label>
            <input class="form-control" id="entradaOperador" placeholder="ex: joao_silva">
          </div>
        </div>
        <div class="modal-custom-footer">
          <button class="btn-outline" id="cancelEntradaBtn">Cancelar</button>
          <button class="btn-success" id="btnConfirmarEntrada">
            <i class="fa-solid fa-check"></i> Confirmar Entrada
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL CUSTOMIZADO - SAÍDA -->
    <div id="modalSaida" class="modal-custom">
      <div class="modal-custom-content">
        <div class="modal-custom-header">
          <span class="modal-custom-title">
            <i class="fa-solid fa-arrow-up" style="color:var(--danger);margin-right:8px"></i>
            Registrar Saída
          </span>
          <button class="modal-custom-close" id="closeSaidaModal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-custom-body">
          <div class="form-group">
            <label class="form-label">Registro de Estoque *</label>
            <select class="form-control" id="saidaEstoqueId"></select>
          </div>
          <div id="saidaInfoBox" style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:10px;margin-bottom:16px;font-size:13px;color:var(--text-secondary)">
            Selecione um registro para ver o saldo disponível.
          </div>
          <div class="form-group">
            <label class="form-label">Quantidade *</label>
            <input class="form-control" id="saidaQtd" type="number" min="1" placeholder="0">
          </div>
          <div class="form-group">
            <label class="form-label">Operador</label>
            <input class="form-control" id="saidaOperador" placeholder="ex: maria_santos">
          </div>
        </div>
        <div class="modal-custom-footer">
          <button class="btn-outline" id="cancelSaidaBtn">Cancelar</button>
          <button class="btn-danger" id="btnConfirmarSaida">
            <i class="fa-solid fa-check"></i> Confirmar Saída
          </button>
        </div>
      </div>
    </div>
  `;

  await carregarDados();

  document.getElementById("btnEntrada").onclick = () => abrirModalEntrada();
  document.getElementById("btnSaida").onclick = () => abrirModalSaida();
  document.getElementById("btnConfirmarEntrada").onclick = confirmarEntrada;
  document.getElementById("btnConfirmarSaida").onclick = confirmarSaida;
  document.getElementById("closeEntradaModal").onclick = () =>
    closeModal("modalEntrada");
  document.getElementById("cancelEntradaBtn").onclick = () =>
    closeModal("modalEntrada");
  document.getElementById("closeSaidaModal").onclick = () =>
    closeModal("modalSaida");
  document.getElementById("cancelSaidaBtn").onclick = () =>
    closeModal("modalSaida");
}

async function carregarDados() {
  try {
    [estoqueList, produtosList] = await Promise.all([
      estoqueApi.listar().catch(() => []),
      produtosApi.listar().catch(() => []),
    ]);
    const lista = Array.isArray(estoqueList)
      ? estoqueList
      : estoqueList?.estoque || [];
    estoqueList = lista;
    renderTabela(lista);
  } catch (e) {
    toast("Erro ao carregar estoque: " + e.message, "error");
    document.getElementById(
      "bodyEstoque"
    ).innerHTML = `<tr><td colspan="7">${emptyState(
      "fa-triangle-exclamation",
      "Erro ao carregar dados."
    )}</td></tr>`;
  }
}

function renderTabela(lista) {
  const tbody = document.getElementById("bodyEstoque");
  if (!tbody) return;

  if (!lista?.length) {
    tbody.innerHTML = `<tr><td colspan="7">${emptyState(
      "fa-warehouse",
      "Nenhum registro de estoque."
    )}</td></tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map((e) => {
      const saldo = e.saldo ?? e.quantidade ?? e.estoque ?? 0;
      const item = (Array.isArray(produtosList) ? produtosList : []).find(
        (p) => p.codigo === (e.item_codigo || e.codigo)
      );

      let statusClass = "success";
      if (saldo <= 0) statusClass = "danger";
      else if (saldo < 5) statusClass = "warning";

      return `
      <tr>
        <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${
          e.id ?? "—"
        }</td>
        <td style="font-family:var(--font-mono);font-size:12px">${escapeHtml(
          e.item_codigo || e.codigo || "—"
        )}</td>
        <td style="font-weight:500">${escapeHtml(
          item?.descricao || item?.nome || e.descricao || "—"
        )}</td>
        <td><span class="badge badge-${statusClass}">${saldo} un.</span></td>
        <td>${formatMoeda(item?.valor || item?.preco || 0)}</td>
        <td class="muted">${escapeHtml(e.operador || "—")}</td>
        <td>
          <div class="action-group">
            <button class="btn-success" style="padding:5px 10px;font-size:12px"
              onclick='window._quickEntrada("${escapeHtml(
                e.item_codigo || e.codigo || ""
              )}")'>
              <i class="fa-solid fa-plus"></i>
            </button>
            <button class="btn-danger" style="padding:5px 10px;font-size:12px"
              onclick='window._quickSaida("${e.id}")'>
              <i class="fa-solid fa-minus"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");

  window._quickEntrada = (itemCodigo) => abrirModalEntrada(itemCodigo);
  window._quickSaida = (estoqueId) => abrirModalSaida(estoqueId);
}

function popularSelectProdutos(selectId, valorPadrao = "") {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const lista = Array.isArray(produtosList) ? produtosList : [];
  sel.innerHTML =
    `<option value="">Selecione um produto...</option>` +
    lista
      .map(
        (p) => `
      <option value="${escapeHtml(p.codigo)}" ${
          p.codigo === valorPadrao ? "selected" : ""
        }>
        ${escapeHtml(p.descricao || p.nome || p.codigo)} — ${escapeHtml(
          p.codigo
        )}
      </option>
    `
      )
      .join("");
}

function popularSelectEstoque(selectId, valorPadrao = "") {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML =
    `<option value="">Selecione um registro...</option>` +
    estoqueList
      .map((e) => {
        const saldo = e.saldo ?? e.quantidade ?? 0;
        return `
        <option value="${e.id}" data-saldo="${saldo}" ${
          String(e.id) === String(valorPadrao) ? "selected" : ""
        }>
          #${e.id} — ${escapeHtml(e.item_codigo || "")} (saldo: ${saldo})
        </option>
      `;
      })
      .join("");
}

function abrirModalEntrada(itemCodigo = "") {
  popularSelectProdutos("entradaItemCodigo", itemCodigo);
  document.getElementById("entradaQtd").value = "";
  document.getElementById("entradaOperador").value = "";
  openModal("modalEntrada");
}

function abrirModalSaida(estoqueId = "") {
  popularSelectEstoque("saidaEstoqueId", estoqueId);
  document.getElementById("saidaQtd").value = "";
  document.getElementById("saidaOperador").value = "";

  const sel = document.getElementById("saidaEstoqueId");
  const atualizarInfo = () => {
    const opt = sel.options[sel.selectedIndex];
    const saldo = opt?.dataset?.saldo;
    const info = document.getElementById("saidaInfoBox");
    if (saldo !== undefined) {
      info.innerHTML = `<i class="fa-solid fa-boxes-stacked" style="margin-right:6px;color:var(--accent)"></i>
        Saldo disponível: <strong style="color:var(--text-primary)">${saldo} unidades</strong>`;
    } else {
      info.textContent = "Selecione um registro para ver o saldo disponível.";
    }
  };
  sel.onchange = atualizarInfo;
  if (estoqueId) atualizarInfo();
  openModal("modalSaida");
}

async function confirmarEntrada() {
  const itemCodigo = document.getElementById("entradaItemCodigo").value;
  const quantidade = parseInt(document.getElementById("entradaQtd").value);
  const operador = document.getElementById("entradaOperador").value.trim();

  if (!itemCodigo) return toast("Selecione um produto.", "error");
  if (!quantidade || quantidade <= 0)
    return toast("Informe uma quantidade válida.", "error");

  const btn = document.getElementById("btnConfirmarEntrada");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processando...';

  try {
    await estoqueApi.entrada({ item_codigo: itemCodigo, quantidade, operador });
    toast("Entrada registrada com sucesso!", "success");
    closeModal("modalEntrada");
    await carregarDados();
  } catch (e) {
    toast("Erro: " + e.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Confirmar Entrada';
  }
}

async function confirmarSaida() {
  const estoqueId = document.getElementById("saidaEstoqueId").value;
  const quantidade = parseInt(document.getElementById("saidaQtd").value);
  const operador = document.getElementById("saidaOperador").value.trim();

  if (!estoqueId) return toast("Selecione um registro de estoque.", "error");
  if (!quantidade || quantidade <= 0)
    return toast("Informe uma quantidade válida.", "error");

  const registro = estoqueList.find((e) => String(e.id) === String(estoqueId));
  const saldo = registro?.saldo ?? registro?.quantidade ?? Infinity;
  if (quantidade > saldo) {
    return toast(`Saldo insuficiente! Disponível: ${saldo} unidades.`, "error");
  }

  const btn = document.getElementById("btnConfirmarSaida");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processando...';

  try {
    await estoqueApi.saida(estoqueId, { quantidade, operador });
    toast("Saída registrada com sucesso!", "success");
    closeModal("modalSaida");
    await carregarDados();
  } catch (e) {
    toast("Erro: " + e.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Confirmar Saída';
  }
}
