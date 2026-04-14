/* ═══════════════════════════════════════════════
   utils.js — Funções auxiliares
═══════════════════════════════════════════════ */

export function formatMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor ?? 0);
}

export function formatData(str) {
  if (!str) return '—';
  const d = new Date(str);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(d);
}

export function formatDataCurta(str) {
  if (!str) return '—';
  const d = new Date(str);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(d);
}

export function validarCampo(valor, nome) {
  if (valor === null || valor === undefined || valor === '') {
    throw new Error(`Campo "${nome}" é obrigatório.`);
  }
}

export function validarNumeroPositivo(valor, nome) {
  const n = parseFloat(valor);
  if (isNaN(n) || n <= 0) throw new Error(`"${nome}" deve ser um número positivo.`);
  return n;
}

export function gerarId() {
  return Math.random().toString(36).substr(2, 9);
}

export function debounce(fn, delay = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function badge(tipo, texto) {
  const map = {
    entrada:   'success',
    saida:     'danger',
    ajuste:    'warning',
    ativo:     'success',
    inativo:   'muted',
    venda:     'info',
    baixo:     'danger',
    alto:      'warning',
    normal:    'accent',
  };
  const cls = map[tipo?.toLowerCase()] ?? 'muted';
  return `<span class="badge badge-${cls}">${escapeHtml(texto ?? tipo)}</span>`;
}

export function emptyState(icon, msg) {
  return `<div class="empty-state">
    <i class="fa-solid ${icon}"></i>
    <p>${msg}</p>
  </div>`;
}
