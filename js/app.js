/* ═══════════════════════════════════════════════
   app.js — Inicialização, roteamento, tema, utilitários UI
═══════════════════════════════════════════════ */
import { renderDashboard } from "./modules/dashboard.js";
import { renderProdutos } from "./modules/produtos.js";
import { renderEstoque } from "./modules/estoque.js";
import { renderVendas } from "./modules/vendas.js";
import { renderRelatorios } from "./modules/relatorios.js";
import { renderLogs } from "./modules/logs.js";

/* ── VIEW MAP ────────────────────────────────── */
const views = {
  dashboard: { render: renderDashboard, title: "Dashboard", quickAction: null },
  produtos: {
    render: renderProdutos,
    title: "Produtos",
    quickAction: () => document.getElementById("btnNovoProduto")?.click(),
  },
  estoque: {
    render: renderEstoque,
    title: "Estoque",
    quickAction: () => document.getElementById("btnEntrada")?.click(),
  },
  vendas: {
    render: renderVendas,
    title: "Vendas",
    quickAction: () => document.getElementById("btnNovaVenda")?.click(),
  },
  relatorios: {
    render: renderRelatorios,
    title: "Relatórios",
    quickAction: null,
  },
  logs: { render: renderLogs, title: "Logs", quickAction: null },
};

let currentView = "dashboard";

/* ── NAVIGATION ──────────────────────────────── */
async function navigate(viewKey) {
  if (!views[viewKey]) return;
  currentView = viewKey;

  // Update nav
  document.querySelectorAll(".nav-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.view === viewKey);
  });

  // Update topbar title
  document.getElementById("topbarTitle").textContent = views[viewKey].title;

  // Update quick action button
  const btn = document.getElementById("quickActionBtn");
  const hasQuickAction = !!views[viewKey].quickAction;
  btn.style.display = hasQuickAction ? "" : "none";

  // Render view
  const container = document.getElementById("viewContainer");
  container.style.opacity = "0";
  container.style.transform = "translateY(8px)";

  const view = views[viewKey];
  try {
    await view.render(container);
  } catch (e) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation" style="color:var(--danger)"></i>
        <p style="color:var(--danger)">Erro ao carregar a view: ${e.message}</p>
      </div>`;
    console.error("View error:", e);
  }

  container.style.transition = "opacity 0.2s ease, transform 0.2s ease";
  requestAnimationFrame(() => {
    container.style.opacity = "1";
    container.style.transform = "translateY(0)";
  });

  // Close sidebar on mobile
  if (window.innerWidth < 900) {
    document.getElementById("sidebar").classList.remove("open");
  }
}

/* ── THEME ───────────────────────────────────── */
function initTheme() {
  const saved = localStorage.getItem("stockos-theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("stockos-theme", next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const icon = document.getElementById("themeIcon");
  if (!icon) return;
  icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
}

/* ── TOAST ───────────────────────────────────── */
export function toast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const icons = {
    success: "fa-circle-check",
    error: "fa-circle-xmark",
    info: "fa-circle-info",
  };
  const cls =
    type === "error" ? "error" : type === "success" ? "success" : "info";

  const el = document.createElement("div");
  el.className = `toast-item ${cls}`;
  el.innerHTML = `<i class="fa-solid ${
    icons[type] || icons.info
  }"></i><span>${message}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.transition = "opacity 0.3s, transform 0.3s";
    el.style.opacity = "0";
    el.style.transform = "translateX(20px)";
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

/* ── MODAL HELPERS ───────────────────────────── */
export function showModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const m = bootstrap.Modal.getOrCreateInstance(el);
  m.show();
}

export function hideModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const m = bootstrap.Modal.getInstance(el);
  if (m) m.hide();
}

/* ── INIT ────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();

  // Nav links
  document.querySelectorAll(".nav-item[data-view]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigate(el.dataset.view);
    });
  });

  // Theme toggle
  document
    .getElementById("themeToggle")
    ?.addEventListener("click", toggleTheme);

  // Quick action button
  document.getElementById("quickActionBtn")?.addEventListener("click", () => {
    views[currentView]?.quickAction?.();
  });

  // Sidebar toggle (mobile)
  document.getElementById("sidebarToggle")?.addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  // Close sidebar on outside click
  document.addEventListener("click", (e) => {
    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("sidebarToggle");
    if (
      window.innerWidth < 900 &&
      sidebar.classList.contains("open") &&
      !sidebar.contains(e.target) &&
      !toggle?.contains(e.target)
    ) {
      sidebar.classList.remove("open");
    }
  });

  // Default view
  navigate("dashboard");
});

/* ── MODAIS CUSTOMIZADOS ───────────────────────────── */
export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.style.display = "flex";
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => {
    modal.classList.add("show");
  });
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("show");
  setTimeout(() => {
    modal.style.display = "none";
    document.body.style.overflow = "";
  }, 200);
}
