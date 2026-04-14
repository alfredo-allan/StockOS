# 🎨 StockOS - Frontend

## Sistema de Gerenciamento de Estoque - Interface Web

---

## 📋 Sobre o Projeto

Frontend desenvolvido em **JavaScript puro (Vanilla JS)** para o Sistema de Gerenciamento de Estoque.

Interface moderna com suporte a **tema Dark/Light**, design responsivo e dashboard analítico.

---

## 🚀 Tecnologias Utilizadas

| Tecnologia        | Finalidade              |
| ----------------- | ----------------------- |
| HTML5             | Estrutura das páginas   |
| CSS3              | Estilização e temas     |
| JavaScript (ES6+) | Lógica e interatividade |
| Chart.js          | Gráficos                |
| Font Awesome      | Ícones                  |
| Google Fonts      | Tipografia              |

---

## 📁 Estrutura do Projeto

```bash
frontend/
├── index.html
├── css/
│   └── global.css
└── js/
    ├── api.js
    ├── app.js
    ├── utils.js
    └── modules/
        ├── dashboard.js
        ├── produtos.js
        ├── estoque.js
        ├── vendas.js
        ├── relatorios.js
        └── logs.js
```

---

## 🎯 Funcionalidades

| Módulo     | Descrição       |
| ---------- | --------------- |
| Dashboard  | KPIs e gráficos |
| Produtos   | CRUD completo   |
| Estoque    | Entrada e saída |
| Vendas     | Carrinho        |
| Relatórios | Análises        |
| Logs       | Histórico       |

---

## 🎨 Características

* ✅ Tema Dark/Light
* ✅ Layout responsivo
* ✅ Modais customizados
* ✅ Gráficos interativos
* ✅ Feedback visual (toasts)

---

## 🔧 Instalação e Execução

### 📌 Pré-requisitos

* Backend Flask em `http://localhost:5000`
* Navegador atualizado

### 🚀 Passos

```bash
# Clonar repositório
git clone https://github.com/alfredo-allan/My-Make-System.git

# Entrar no projeto
cd My-Make-System

# Executar servidor local
python -m http.server 5500
```

### 🌐 Acesso

* Frontend: [http://localhost:5500](http://localhost:5500)
* Backend: [http://localhost:5000](http://localhost:5000)

---

## 🔗 Conexão com Backend

```javascript
export const BASE_URL = "http://localhost:5000";

// Exemplos de endpoints:
// GET  /items/
// POST /items/
// POST /estoque
// POST /vendas/
```

---

## 📸 Telas do Sistema

### 📊 Dashboard

* KPIs
* Gráfico semanal
* Atalhos rápidos

### 📦 Produtos

* Listagem
* Busca
* Modal CRUD

### 📊 Estoque

* Saldo atual
* Entrada/saída

### 💰 Vendas

* Carrinho dinâmico
* Finalização automática

### 📈 Relatórios

* Estoque baixo/alto
* Movimentações
* Semanal

---

## 🎨 Temas

| Tema  | Descrição     |
| ----- | ------------- |
| Dark  | Padrão escuro |
| Light | Fundo claro   |

Preferência salva no **localStorage**.

---

## 🛠️ Personalização

### Alterar API

```javascript
export const BASE_URL = "http://seu-backend:5000";
```

### Cores

```css
:root {
  --accent: #6382ff;
  --success: #2ecc71;
  --danger: #e74c3c;
  --warning: #f39c12;
}
```

---

## 📦 Dependências (CDN)

```html
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans">
```

---

## ✅ Status do Projeto

| Funcionalidade | Status |
| -------------- | ------ |
| Dashboard      | ✅      |
| Produtos       | ✅      |
| Estoque        | ✅      |
| Vendas         | ✅      |
| Relatórios     | ✅      |
| Logs           | ✅      |
| Tema           | ✅      |
| Responsivo     | ✅      |

---

## 👨‍💻 Autor

**Alfredo Allan Teixeira Sousa**

* GitHub: @alfredo-allan

---

## 📄 Licença

Projeto acadêmico.

---

## 🔗 Links

* Backend
* API
* Chart.js
