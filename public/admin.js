// ============================================
// Barbearia Dom Estilo - Script Admin
// ============================================

const API_URL = window.location.origin;

// Elementos do DOM
const tableContainer = document.getElementById('table-container');
const totalCount = document.getElementById('total-count');
const btnRefresh = document.getElementById('btn-refresh');
const alertSuccess = document.getElementById('admin-alert-success');
const alertError = document.getElementById('admin-alert-error');
const alertSuccessText = document.getElementById('admin-alert-success-text');
const alertErrorText = document.getElementById('admin-alert-error-text');
const filterData = document.getElementById('filter-data');
const filterServico = document.getElementById('filter-servico');

let todosAgendamentos = [];

// ---- Inicialização ----
document.addEventListener('DOMContentLoaded', () => {
  carregarAgendamentos();

  // Atualizar automaticamente a cada 30 segundos
  setInterval(carregarAgendamentos, 30000);
});

// Eventos
btnRefresh.addEventListener('click', () => {
  carregarAgendamentos();
  mostrarAlerta('success', 'Lista atualizada!');
});

filterData.addEventListener('change', renderizarTabela);
filterServico.addEventListener('change', renderizarTabela);

// ---- Alertas ----
function mostrarAlerta(tipo, mensagem) {
  esconderAlertas();

  if (tipo === 'success') {
    alertSuccessText.textContent = mensagem;
    alertSuccess.classList.add('alert--visible');
  } else {
    alertErrorText.textContent = mensagem;
    alertError.classList.add('alert--visible');
  }

  setTimeout(esconderAlertas, 4000);
}

function esconderAlertas() {
  alertSuccess.classList.remove('alert--visible');
  alertError.classList.remove('alert--visible');
}

// ---- Carregar Agendamentos ----
async function carregarAgendamentos() {
  try {
    const response = await fetch(`${API_URL}/agendamentos`);

    if (!response.ok) {
      throw new Error('Erro ao buscar agendamentos');
    }

    todosAgendamentos = await response.json();
    renderizarTabela();
  } catch (error) {
    console.error('Erro:', error);
    tableContainer.innerHTML = `
      <div class="table-wrapper table-wrapper--empty">
        <div class="empty-icon">⚠️</div>
        <p class="empty-text">Erro ao carregar agendamentos.<br>Verifique se o servidor está rodando.</p>
      </div>
    `;
    totalCount.textContent = '0 agendamentos';
  }
}

// ---- Renderizar Tabela ----
function renderizarTabela() {
  // Aplicar filtros
  let agendamentosFiltrados = [...todosAgendamentos];

  const dataFiltro = filterData.value;
  const servicoFiltro = filterServico.value;

  if (dataFiltro) {
    agendamentosFiltrados = agendamentosFiltrados.filter(a => {
      const dataAgendamento = a.data.split('T')[0]; // ISO date fix
      return dataAgendamento === dataFiltro;
    });
  }

  if (servicoFiltro) {
    agendamentosFiltrados = agendamentosFiltrados.filter(a => a.servico === servicoFiltro);
  }

  // Atualizar contagem
  totalCount.textContent = `${agendamentosFiltrados.length} agendamento${agendamentosFiltrados.length !== 1 ? 's' : ''}`;

  // Se não tem agendamentos
  if (agendamentosFiltrados.length === 0) {
    const mensagem = todosAgendamentos.length === 0
      ? 'Nenhum agendamento cadastrado ainda.'
      : 'Nenhum agendamento encontrado com os filtros aplicados.';

    tableContainer.innerHTML = `
      <div class="table-wrapper table-wrapper--empty">
        <div class="empty-icon">📭</div>
        <p class="empty-text">${mensagem}</p>
      </div>
    `;
    return;
  }

  // Montar tabela
  let html = `
    <div class="table-wrapper">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Telefone</th>
            <th>Data</th>
            <th>Horário</th>
            <th>Serviço</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
  `;

  agendamentosFiltrados.forEach(ag => {
    const dataFormatada = formatarData(ag.data);
    const horarioFormatado = formatarHorario(ag.horario);

    html += `
      <tr id="row-${ag.id}">
        <td><strong>${escapeHtml(ag.nome)}</strong></td>
        <td>${escapeHtml(ag.telefone)}</td>
        <td>${dataFormatada}</td>
        <td>${horarioFormatado}</td>
        <td><span class="service-badge">${escapeHtml(ag.servico)}</span></td>
        <td>
          <button class="btn btn--danger btn--small" onclick="excluirAgendamento(${ag.id})" title="Excluir agendamento">
            🗑️ Excluir
          </button>
        </td>
      </tr>
    `;
  });

  html += `
        </tbody>
      </table>
    </div>
  `;

  tableContainer.innerHTML = html;
}

// ---- Excluir Agendamento ----
async function excluirAgendamento(id) {
  if (!confirm('Tem certeza que deseja excluir este agendamento?')) return;

  try {
    const response = await fetch(`${API_URL}/agendamentos/${id}`, {
      method: 'DELETE'
    });

    const resultado = await response.json();

    if (response.ok) {
      mostrarAlerta('success', resultado.mensagem || 'Agendamento excluído com sucesso!');
      // Remover do array local e re-renderizar
      todosAgendamentos = todosAgendamentos.filter(a => a.id !== id);
      renderizarTabela();
    } else {
      mostrarAlerta('error', resultado.erro || 'Erro ao excluir agendamento.');
    }
  } catch (error) {
    console.error('Erro:', error);
    mostrarAlerta('error', 'Erro de conexão com o servidor.');
  }
}

// ---- Utilidades ----
function formatarData(dataISO) {
  const data = new Date(dataISO);
  const dia = String(data.getUTCDate()).padStart(2, '0');
  const mes = String(data.getUTCMonth() + 1).padStart(2, '0');
  const ano = data.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

function formatarHorario(horario) {
  // horario pode vir como "HH:MM:SS" ou "HH:MM"
  return horario ? horario.substring(0, 5) : '';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
