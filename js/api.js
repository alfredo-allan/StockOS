/* ═══════════════════════════════════════════════
   api.js — Mapeamento exato das rotas Flask
   Lido diretamente do código-fonte do backend
═══════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════
   api.js — Mapeamento exato das rotas Flask
═══════════════════════════════════════════════ */

export const BASE_URL = "http://localhost:5000";

const defaultHeaders = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

async function request(method, path, body = null) {
  const opts = {
    method,
    headers: defaultHeaders,
    mode: "cors", // ← ADICIONAR
    credentials: "omit", // ← ADICIONAR (não envia cookies)
  };

  if (body !== null) opts.body = JSON.stringify(body);

  try {
    const res = await fetch(`${BASE_URL}${path}`, opts);

    // Segue redirect manualmente se necessário (evita problema CORS com 308)
    if (res.status === 308 || res.status === 301 || res.status === 302) {
      const location = res.headers.get("Location");
      if (location)
        return request(method, location.replace(BASE_URL, ""), body);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(`Erro ${res.status}:`, data);
      throw new Error(data.error || data.message || `HTTP ${res.status}`);
    }
    return data;
  } catch (error) {
    console.error(`Falha na requisição ${method} ${path}:`, error);
    throw error;
  }
}

const http = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  delete: (path, body) => request("DELETE", path, body),
};

/* ══════════════════════════════════════════════
   ITEMS  →  url_prefix="/items"
   GET    /items/          → lista todos
   GET    /items/<id>      → busca por id
   POST   /items  ou /items/  → cria
   PUT    /items/<id>      → atualiza
   DELETE /items/<id>      → deleta
   Response to_dict(): { id, codigo, descricao, valor, ... }
══════════════════════════════════════════════ */
export const produtosApi = {
  listar: () => http.get("/items/"),
  buscar: (id) => http.get(`/items/${id}`),
  criar: (data) => http.post("/items/", data),
  atualizar: (id, data) => http.put(`/items/${id}`, data),
  deletar: (id) => http.delete(`/items/${id}`),
};

/* ══════════════════════════════════════════════
   ESTOQUE  →  url_prefix="/estoque"
   POST   /estoque          → entrada  { operador, quantidade, item_codigo }
   GET    /estoque/         → lista todos
   DELETE /estoque/<id>     → saída/exclusão  { quantidade, operador? }
   GET    /estoque/baixo?limite=  → estoque baixo
   GET    /estoque/alto?limite=   → estoque alto
   Response to_dict(): { id, quantidade, operador, item_id, ... }
══════════════════════════════════════════════ */
export const estoqueApi = {
  listar: () => http.get("/estoque/"),

  // POST /estoque — cria ou atualiza entrada
  entrada: ({ item_codigo, quantidade, operador }) =>
    http.post("/estoque", {
      item_codigo,
      quantidade: parseInt(quantidade),
      operador,
    }),

  // DELETE /estoque/<id> com body { quantidade, operador }
  saida: (estoqueId, { quantidade, operador }) =>
    http.delete(`/estoque/${estoqueId}`, {
      quantidade: parseInt(quantidade),
      operador,
    }),

  baixo: (limite = 5) => http.get(`/estoque/baixo?limite=${limite}`),
  alto: (limite = 50) => http.get(`/estoque/alto?limite=${limite}`),
};

/* ══════════════════════════════════════════════
   VENDAS  →  url_prefix="/vendas"
   POST   /vendas  ou /vendas/   → cria venda
     body: { operador, itens: [{ item_codigo, quantidade }] }
   GET    /vendas/               → lista todas
   GET    /vendas/<id>           → busca por id
   Response: { id, operador, data_venda, valor_total,
               itens: [{ item_codigo, quantidade, valor_unitario, valor_total, descricao }] }
══════════════════════════════════════════════ */
export const vendasApi = {
  listar: () => http.get("/vendas/"),
  buscar: (id) => http.get(`/vendas/${id}`),

  criar: ({ operador, itens }) =>
    http.post("/vendas/", {
      operador: operador || "frontend",
      itens: itens.map((i) => ({
        item_codigo: i.item_codigo || i.codigo_produto,
        quantidade: parseInt(i.quantidade),
      })),
    }),
};

/* ══════════════════════════════════════════════
   LOGS  →  url_prefix="/estoque_log"
   GET /estoque_log/              → lista todos
     Response: array de { id, data_operacao, estoque_id,
       quantidade_alterada, tipo_movimento, quantidade_anterior,
       quantidade_nova, operador, observacao, item_codigo }
   GET /estoque_log/movimentacoes
     Response: { relatorio, total_registros, movimentacoes[], timestamp }
   GET /estoque_log/semanal?dias=7
     Response: { relatorio, periodo, resumo: { total_entradas,
       total_saidas, total_vendas, saldo_estoque }, total_movimentacoes }
   DELETE /estoque_log/<id>       → deleta log
══════════════════════════════════════════════ */
export const logsApi = {
  // ← barra no final para evitar 308 redirect
  listar: () => http.get("/estoque_log/"),
  movimentacoes: () => http.get("/estoque_log/movimentacoes"),
  semanal: (dias = 7) => http.get(`/estoque_log/semanal?dias=${dias}`),
};

/* ══════════════════════════════════════════════
   DASHBOARD — composto no front (sem rota própria)
   Combina /items/ + /vendas/ + /estoque_log/
══════════════════════════════════════════════ */
export const dashboardApi = {
  resumo: async () => {
    const [items, vendas, logs] = await Promise.all([
      http.get("/items/").catch(() => []),
      http.get("/vendas/").catch(() => []),
      http.get("/estoque_log/").catch(() => []),
    ]);

    const listaItems = Array.isArray(items) ? items : [];
    const listaVendas = Array.isArray(vendas) ? vendas : [];
    const listaLogs = Array.isArray(logs) ? logs : [];

    // Valor total: saldo do estoque × valor do item
    // /items/ retorna { id, codigo, descricao, valor }
    // /estoque/ retorna { id, quantidade, item_id }
    // Calculamos pelo que a listagem de logs e items nos dá
    const valorTotal = listaItems.reduce((sum, it) => {
      // Tenta pegar saldo de algum campo disponível
      const saldo = it.quantidade ?? it.saldo ?? 0;
      return sum + saldo * (it.valor || 0);
    }, 0);

    // Agrupa logs por dia da semana para o gráfico
    // tipo_movimento: "ENTRADA" | "SAIDA" | "VENDA" | "EXCLUSAO"
    const diasSemana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const entPorDia = Array(7).fill(0);
    const saiPorDia = Array(7).fill(0);

    listaLogs.forEach((l) => {
      const d = new Date(l.data_operacao || "");
      const dia = d.getDay();
      if (isNaN(dia)) return;

      const tipo = (l.tipo_movimento || "").toUpperCase();
      const qtd = Math.abs(l.quantidade_alterada || 0);

      if (tipo === "ENTRADA") {
        entPorDia[dia] += qtd;
      } else if (tipo === "SAIDA" || tipo === "VENDA" || tipo === "EXCLUSAO") {
        saiPorDia[dia] += qtd;
      }
    });

    // Vendas de hoje
    const hoje = new Date().toDateString();
    const vendasHoje = listaVendas.filter((v) => {
      return new Date(v.data_venda || "").toDateString() === hoje;
    }).length;

    return {
      total_produtos: listaItems.length,
      valor_total_estoque: valorTotal,
      vendas_hoje: vendasHoje,
      total_vendas: listaVendas.length,
      semanal: {
        labels: diasSemana,
        entradas: entPorDia,
        saidas: saiPorDia,
      },
      _raw: { items: listaItems, vendas: listaVendas, logs: listaLogs },
    };
  },
};

/* ══════════════════════════════════════════════
   RELATÓRIOS — aliases para as rotas reais
══════════════════════════════════════════════ */
export const relatoriosApi = {
  // /estoque/baixo → { relatorio, limite, total_produtos_abaixo, produtos[], timestamp }
  estoqueBaixo: (limite = 5) => estoqueApi.baixo(limite),

  // /estoque/alto  → { relatorio, limite, total_produtos_acima, produtos[], timestamp }
  estoqueAlto: (limite = 50) => estoqueApi.alto(limite),

  // /estoque_log/semanal → { resumo: { total_entradas, total_saidas, total_vendas, saldo_estoque } }
  semanal: () => logsApi.semanal(7),

  // /estoque_log/movimentacoes → { movimentacoes[] }
  movimentacoes: () => logsApi.movimentacoes(),
};
