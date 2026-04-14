/* ═══════════════════════════════════════════════
   produtos.js — Modais customizados sem Bootstrap
   Campos do backend: codigo, descricao, valor, categoria, localizacao
═══════════════════════════════════════════════ */
import { produtosApi } from "../api.js";
import { formatMoeda, escapeHtml, debounce, emptyState } from "../utils.js";
import { toast, openModal, closeModal } from "../app.js";

let todosItens = [];

export async function renderProdutos(container) {
  container.innerHTML = `
    <div class="section-header" style="margin-bottom:20px">
      <div class="search-bar" style="flex:1;max-width:320px">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input class="form-control" id="searchProdutos" placeholder="Buscar por descrição, código...">
      </div>
      <button class="btn-primary" id="btnNovoProduto">
        <i class="fa-solid fa-plus"></i> Novo Produto
      </button>
    </div>

    <div class="table-wrap">
      <table class="data-table" id="tableProdutos">
        <thead>
          <tr>
            <th>Código</th><th>Descrição</th><th>Categoria</th>
            <th>Localização</th><th>Valor</th><th>Ações</th>
          </tr>
        </thead>
        <tbody id="bodyProdutos">
          <tr><td colspan="6"><div class="loader-screen" style="min-height:180px"><div class="loader-spinner"></div></div></td></tr>
        </tbody>
      </table>
    </div>

    <!-- MODAL CUSTOMIZADO - PRODUTO -->
    <div id="modalProduto" class="modal-custom">
      <div class="modal-custom-content">
        <div class="modal-custom-header">
          <span class="modal-custom-title" id="modalProdutoTitulo">Novo Produto</span>
          <button class="modal-custom-close" id="closeProdutoModal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-custom-body">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="form-group">
                <label class="form-label">Código (EAN/SKU) *</label>
                <input class="form-control" id="itemCodigo" placeholder="ex: 7891234567890">
              </div>
            </div>
            <div class="col-md-8">
              <div class="form-group">
                <label class="form-label">Descrição *</label>
                <input class="form-control" id="itemDescricao" placeholder="Descrição do produto">
              </div>
            </div>
            <div class="col-md-4">
              <div class="form-group">
                <label class="form-label">Valor (R$) *</label>
                <input class="form-control" id="itemValor" type="number" min="0" step="0.01" placeholder="0,00">
              </div>
            </div>
            <div class="col-md-4">
              <div class="form-group">
                <label class="form-label">Categoria</label>
                <input class="form-control" id="itemCategoria" placeholder="ex: Eletrônicos">
              </div>
            </div>
            <div class="col-md-4">
              <div class="form-group">
                <label class="form-label">Localização</label>
                <input class="form-control" id="itemLocalizacao" placeholder="ex: Prateleira A1">
              </div>
            </div>
          </div>
        </div>
        <div class="modal-custom-footer">
          <button class="btn-outline" id="cancelProdutoBtn">Cancelar</button>
          <button class="btn-primary" id="btnSalvarProduto">
            <i class="fa-solid fa-floppy-disk"></i> Salvar
          </button>
        </div>
      </div>
    </div>
  `;

  await carregarProdutos();

  document.getElementById("btnNovoProduto").onclick = () => abrirModal();
  document.getElementById("btnSalvarProduto").onclick = salvar;
  document.getElementById("closeProdutoModal").onclick = () =>
    closeModal("modalProduto");
  document.getElementById("cancelProdutoBtn").onclick = () =>
    closeModal("modalProduto");

  const search = debounce((e) => filtrar(e.target.value), 250);
  document.getElementById("searchProdutos").addEventListener("input", search);
}

async function carregarProdutos() {
  try {
    const res = await produtosApi.listar();
    todosItens = Array.isArray(res) ? res : res?.items || [];
    renderTabela(todosItens);
  } catch (e) {
    toast("Erro ao carregar produtos: " + e.message, "error");
    document.getElementById(
      "bodyProdutos"
    ).innerHTML = `<tr><td colspan="6">${emptyState(
      "fa-triangle-exclamation",
      "Verifique a conexão com a API Flask."
    )}</td></tr>`;
  }
}

function renderTabela(lista) {
  const tbody = document.getElementById("bodyProdutos");
  if (!tbody) return;

  if (!lista?.length) {
    tbody.innerHTML = `<tr><td colspan="6">${emptyState(
      "fa-box-open",
      "Nenhum produto cadastrado."
    )}</td></tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map(
      (p) => `
    <tr>
      <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${escapeHtml(
        p.codigo
      )}</td>
      <td style="font-weight:500">${escapeHtml(
        p.descricao || p.nome || "—"
      )}</td>
      <td class="muted">${escapeHtml(p.categoria || "—")}</td>
      <td class="muted">${escapeHtml(p.localizacao || "—")}</td>
      <td style="font-weight:600">${formatMoeda(p.valor || p.preco || 0)}</td>
      <td>
        <div class="action-group">
          <button class="btn-icon edit" title="Editar" onclick='window._editarItem(${
            p.id ?? `"${escapeHtml(p.codigo)}"`
          })'>
            <i class="fa-solid fa-pen"></i>
          </button>
        </div>
      </td>
    </tr>
  `
    )
    .join("");

  window._editarItem = (idOuCodigo) => {
    const p = todosItens.find(
      (x) => x.id === idOuCodigo || x.codigo === idOuCodigo
    );
    if (p) abrirModal(p);
  };
}

function filtrar(termo) {
  if (!termo) return renderTabela(todosItens);
  const t = termo.toLowerCase();
  renderTabela(
    todosItens.filter(
      (p) =>
        (p.descricao || p.nome || "").toLowerCase().includes(t) ||
        (p.codigo || "").toLowerCase().includes(t) ||
        (p.categoria || "").toLowerCase().includes(t)
    )
  );
}

function abrirModal(item = null) {
  document.getElementById("modalProdutoTitulo").textContent = item
    ? "Editar Produto"
    : "Novo Produto";
  document.getElementById("itemCodigo").value = item?.codigo || "";
  document.getElementById("itemDescricao").value =
    item?.descricao || item?.nome || "";
  document.getElementById("itemValor").value = item?.valor || item?.preco || "";
  document.getElementById("itemCategoria").value = item?.categoria || "";
  document.getElementById("itemLocalizacao").value = item?.localizacao || "";
  document.getElementById("itemCodigo").disabled = !!item;

  const btn = document.getElementById("btnSalvarProduto");
  btn.dataset.editId = item?.id ?? "";
  openModal("modalProduto");
}

async function salvar() {
  const btn = document.getElementById("btnSalvarProduto");
  const editId = btn.dataset.editId;

  const dados = {
    codigo: document.getElementById("itemCodigo").value.trim(),
    descricao: document.getElementById("itemDescricao").value.trim(),
    valor: parseFloat(document.getElementById("itemValor").value) || 0,
    categoria: document.getElementById("itemCategoria").value.trim(),
    localizacao: document.getElementById("itemLocalizacao").value.trim(),
  };

  if (!dados.codigo || !dados.descricao) {
    return toast("Código e descrição são obrigatórios.", "error");
  }

  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
  btn.disabled = true;

  try {
    if (editId) {
      await produtosApi.atualizar(editId, dados);
      toast("Produto atualizado!", "success");
    } else {
      await produtosApi.criar(dados);
      toast("Produto criado!", "success");
    }
    closeModal("modalProduto");
    await carregarProdutos();
  } catch (e) {
    toast("Erro: " + e.message, "error");
  } finally {
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar';
    btn.disabled = false;
  }
}
