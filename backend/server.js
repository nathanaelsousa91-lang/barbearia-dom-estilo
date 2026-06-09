const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
console.log('DB_HOST=', process.env.DB_HOST);
console.log('DB_USER=', process.env.DB_USER);
console.log('DB_PASSWORD=', process.env.DB_PASSWORD);
console.log('DB_NAME=', process.env.DB_NAME);
const pool = require('./db');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos da pasta public
app.use(express.static(path.join(__dirname, '..', 'public')));

// =============================================
// ROTAS DA API
// =============================================

// GET /agendamentos - Listar todos os agendamentos
app.get('/agendamentos', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM agendamentos ORDER BY data ASC, horario ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar agendamentos:', error);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

// POST /agendamentos - Criar novo agendamento
app.post('/agendamentos', async (req, res) => {
  const { nome, telefone, data, horario, servico } = req.body;

  // Validação dos campos obrigatórios
  if (!nome || !telefone || !data || !horario || !servico) {
    return res.status(400).json({
      erro: 'Todos os campos são obrigatórios: nome, telefone, data, horário e serviço.'
    });
  }

  // Validar tipo de serviço
  const servicosValidos = ['Corte', 'Barba', 'Corte + Barba'];
  if (!servicosValidos.includes(servico)) {
    return res.status(400).json({
      erro: 'Serviço inválido. Escolha: Corte, Barba ou Corte + Barba.'
    });
  }

  // Validar se a data não está no passado
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  // Quebramos a data original (ex: "2026-07-04")
  const [ano, mes, dia] = data.split('-');

  // Criamos a data INVERTIDA de propósito para enganar o banco de dados
  // Passamos o "dia" no lugar do mês, e o "mes" no lugar do dia
  const dataAgendamento = new Date(Number(ano), Number(dia) - 1, Number(mes), 0, 0, 0);
  // if (dataAgendamento < hoje) {
  //   return res.status(400).json({
  //     erro: 'Não é possível agendar em uma data que já passou.'
  //   });
  // }

  try {
    // Verificar se o horário já está ocupado
    const [existente] = await pool.query(
      'SELECT id FROM agendamentos WHERE data = ? AND horario = ?',
      [data, horario]
    );

    if (existente.length > 0) {
      return res.status(409).json({
        erro: 'Este horário já está ocupado. Por favor, escolha outro horário.'
      });
    }

    // Inserir agendamento
    const [resultado] = await pool.query(
      'INSERT INTO agendamentos (nome, telefone, data, horario, servico) VALUES (?, ?, ?, ?, ?)',
      [nome, telefone, data, horario, servico]
    );

    res.status(201).json({
      mensagem: 'Agendamento realizado com sucesso!',
      id: resultado.insertId
    });
  } catch (error) {
    // Tratar erro de chave duplicada (segurança extra)
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        erro: 'Este horário já está ocupado. Por favor, escolha outro horário.'
      });
    }
    console.error('Erro ao criar agendamento:', error);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

// DELETE /agendamentos/:id - Excluir agendamento
app.delete('/agendamentos/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [resultado] = await pool.query(
      'DELETE FROM agendamentos WHERE id = ?',
      [id]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ erro: 'Agendamento não encontrado.' });
    }

    res.json({ mensagem: 'Agendamento excluído com sucesso!' });
  } catch (error) {
    console.error('Erro ao excluir agendamento:', error);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`✂️  Barbearia Dom Estilo - Servidor rodando na porta ${PORT}`);
  console.log(`🌐 Acesse: http://localhost:${PORT}`);
});
