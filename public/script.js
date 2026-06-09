// ============================================
// Barbearia Dom Estilo - Script de Agendamento
// ============================================

const API_URL = window.location.origin;

// Elementos do DOM
const form = document.getElementById('form-agendamento');
const alertSuccess = document.getElementById('alert-success');
const alertError = document.getElementById('alert-error');
const alertSuccessText = document.getElementById('alert-success-text');
const alertErrorText = document.getElementById('alert-error-text');
const btnAgendar = document.getElementById('btn-agendar');
const inputData = document.getElementById('data');
const inputTelefone = document.getElementById('telefone');

// ---- Inicialização ----
document.addEventListener('DOMContentLoaded', () => {
  configurarDataMinima();
  configurarMascaraTelefone();
});

// Definir data mínima como hoje
function configurarDataMinima() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  inputData.setAttribute('min', `${ano}-${mes}-${dia}`);
}

// Máscara simples de telefone
function configurarMascaraTelefone() {
  inputTelefone.addEventListener('input', (e) => {
    let valor = e.target.value.replace(/\D/g, '');
    if (valor.length > 11) valor = valor.slice(0, 11);

    if (valor.length > 6) {
      valor = `(${valor.slice(0, 2)}) ${valor.slice(2, 7)}-${valor.slice(7)}`;
    } else if (valor.length > 2) {
      valor = `(${valor.slice(0, 2)}) ${valor.slice(2)}`;
    } else if (valor.length > 0) {
      valor = `(${valor}`;
    }

    e.target.value = valor;
  });
}

// ---- Exibir Alertas ----
function mostrarAlerta(tipo, mensagem) {
  esconderAlertas();

  if (tipo === 'success') {
    alertSuccessText.textContent = mensagem;
    alertSuccess.classList.add('alert--visible');
  } else {
    alertErrorText.textContent = mensagem;
    alertError.classList.add('alert--visible');
  }

  // Scroll até o alerta
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Esconder após 6 segundos
  setTimeout(esconderAlertas, 6000);
}

function esconderAlertas() {
  alertSuccess.classList.remove('alert--visible');
  alertError.classList.remove('alert--visible');
}

// ---- Validação ----
function validarFormulario(dados) {
  if (!dados.nome || dados.nome.trim().length < 3) {
    mostrarAlerta('error', 'Por favor, informe seu nome completo (mínimo 3 caracteres).');
    return false;
  }

  if (!dados.telefone || dados.telefone.replace(/\D/g, '').length < 10) {
    mostrarAlerta('error', 'Por favor, informe um telefone válido.');
    return false;
  }

  if (!dados.data) {
    mostrarAlerta('error', 'Por favor, selecione uma data.');
    return false;
  }

  if (!dados.horario) {
    mostrarAlerta('error', 'Por favor, selecione um horário.');
    return false;
  }

  if (!dados.servico) {
    mostrarAlerta('error', 'Por favor, selecione um serviço.');
    return false;
  }

  // Verificar se a data não é no passado
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dataSelecionada = new Date(dados.data);

  return true;
}

// ---- Envio do Formulário ----
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  esconderAlertas();

  const dados = {
    nome: document.getElementById('nome').value.trim(),
    telefone: document.getElementById('telefone').value.trim(),
    data: document.getElementById('data').value,
    horario: document.getElementById('horario').value,
    servico: document.getElementById('servico').value
  };

  // Validação no frontend
  if (!validarFormulario(dados)) return;

  // Desabilitar botão durante o envio
  btnAgendar.disabled = true;
  const textoOriginal = btnAgendar.innerHTML;
  btnAgendar.innerHTML = '<span class="spinner"></span> Agendando...';

  try {
    const response = await fetch(`${API_URL}/agendamentos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });

    const resultado = await response.json();

    if (response.ok) {
      mostrarAlerta('success', resultado.mensagem || 'Agendamento realizado com sucesso! Estamos esperando você. 💈');
      form.reset();
      configurarDataMinima();
    } else {
      mostrarAlerta('error', resultado.erro || 'Erro ao realizar agendamento. Tente novamente.');
    }
  } catch (error) {
    console.error('Erro na requisição:', error);
    mostrarAlerta('error', 'Erro de conexão com o servidor. Verifique se o servidor está rodando.');
  } finally {
    btnAgendar.disabled = false;
    btnAgendar.innerHTML = textoOriginal;
  }
});
