const form = document.getElementById('form-transacao');
const descricaoInput = document.getElementById('descricao');
const valorInput = document.getElementById('valor');
const tipoSelect = document.getElementById('tipo');
const categoriaSelect = document.getElementById('categoria');
const filtroCategoria = document.getElementById('filtro-categoria');
const listaEl = document.getElementById('lista-transacoes');

const saldoBrlEl = document.getElementById('saldo-brl');
const saldoUsdEl = document.getElementById('saldo-usd');
const totalEntradasEl = document.getElementById('total-entradas');
const totalSaidasEl = document.getElementById('total-saidas');

let transacoes = JSON.parse(localStorage.getItem('transacoes')) || [];
let cotacaoDolar = undefined;

function formatarMoeda(valor, moeda) {
  const locale = moeda === 'BRL' ? 'pt-BR' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: moeda
  }).format(valor);
}

function salvarNoNavegador() {
  localStorage.setItem('transacoes', JSON.stringify(transacoes));
}

async function buscarCotacaoDolar() {
  try {
    const resposta = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
    if (!resposta.ok) throw new Error('Erro ao consultar API');

    const dados = await resposta.json();
    cotacaoDolar = parseFloat(dados.USDBRL.bid);
  } catch (erro) {
    cotacaoDolar = null;
  }

  atualizarTela();
}

function criarElementoItem(item) {
  const li = document.createElement('li');
  li.className = `item ${item.tipo}`;

  const info = document.createElement('div');
  info.className = 'item-info';

  const titulo = document.createElement('strong');
  titulo.textContent = item.descricao;

  const categoria = document.createElement('span');
  categoria.className = 'categoria';
  categoria.textContent = item.categoria;

  info.append(titulo, categoria);

  const direita = document.createElement('div');
  direita.className = 'item-direita';

  const valorSpan = document.createElement('span');
  valorSpan.className = 'valor';
  const sinal = item.tipo === 'entrada' ? '+' : '-';
  valorSpan.textContent = `${sinal} ${formatarMoeda(item.valor, 'BRL')}`;

  const btnRemover = document.createElement('button');
  btnRemover.className = 'btn-remover';
  btnRemover.textContent = 'x';
  btnRemover.addEventListener('click', () => removerTransacao(item.id));

  direita.append(valorSpan, btnRemover);
  li.append(info, direita);

  return li;
}

function atualizarTela() {
  const categoriaSelecionada = filtroCategoria.value;

  const filtradas = categoriaSelecionada === 'Todas'
    ? transacoes
    : transacoes.filter((t) => t.categoria === categoriaSelecionada);

  listaEl.innerHTML = '';

  if (filtradas.length === 0) {
    const aviso = document.createElement('li');
    aviso.className = 'vazio';
    aviso.textContent = 'Nenhuma movimentação encontrada.';
    listaEl.appendChild(aviso);
  } else {
    filtradas.forEach((item) => {
      listaEl.appendChild(criarElementoItem(item));
    });
  }

  const totalEntradas = transacoes
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalSaidas = transacoes
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + t.valor, 0);

  const saldo = totalEntradas - totalSaidas;

  totalEntradasEl.textContent = formatarMoeda(totalEntradas, 'BRL');
  totalSaidasEl.textContent = formatarMoeda(totalSaidas, 'BRL');
  saldoBrlEl.textContent = formatarMoeda(saldo, 'BRL');

  if (cotacaoDolar) {
    const saldoUsd = saldo / cotacaoDolar;
    saldoUsdEl.textContent = `${formatarMoeda(saldoUsd, 'USD')} (USD: R$ ${cotacaoDolar.toFixed(2)})`;
  } else if (cotacaoDolar === null) {
    saldoUsdEl.textContent = 'Cotação indisponível';
  }
}

function removerTransacao(id) {
  transacoes = transacoes.filter((t) => t.id !== id);
  salvarNoNavegador();
  atualizarTela();
}

form.addEventListener('submit', (evento) => {
  evento.preventDefault();

  const descricao = descricaoInput.value.trim();
  const valor = parseFloat(valorInput.value);

  if (!descricao || isNaN(valor) || valor <= 0) return;

  const novaTransacao = {
    id: Date.now(),
    descricao,
    valor,
    tipo: tipoSelect.value,
    categoria: categoriaSelect.value
  };

  transacoes.unshift(novaTransacao);
  salvarNoNavegador();
  atualizarTela();

  form.reset();
  descricaoInput.focus();
});

filtroCategoria.addEventListener('change', atualizarTela);

atualizarTela();
buscarCotacaoDolar();