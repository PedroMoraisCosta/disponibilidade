import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {
  getFirestore, collection, doc, onSnapshot, writeBatch,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import { firebaseConfig } from './firebase.js';
import {
  ESTADOS, anoAtual, hoje, esc, dataCurta, textoNoites, sobrepoe, legenda, botoesAno, desenharCalendario,
} from './comum.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const bd = getFirestore(app);

const $ = s => document.querySelector(s);
const ANOS = [0, 1, 2, 3].map(n => anoAtual() + n);

let marcacoes = []; // datas + detalhes juntos
let ano = Math.max(anoAtual(), 2027); // abre em 2027, ou no ano atual quando for mais tarde
let vista = 'calendario';
let emEdicao = null;
let pararLeituras = () => {};

// ---------- Dados ----------
// Escuta as duas coleções: o que se grava num telemóvel aparece logo nos outros.
function ouvirDados() {
  let ocupacao = null;
  let detalhes = null;
  const juntar = () => {
    if (!ocupacao || !detalhes) return;
    marcacoes = ocupacao
      .map(m => ({ ...m, info: detalhes.get(m.id) ?? {} }))
      .sort((a, b) => a.entrada.localeCompare(b.entrada));
    ecra('gestao');
    desenhar();
  };
  const falhou = erro => {
    pararLeituras();
    if (erro.code === 'permission-denied') {
      avisar(`O email ${auth.currentUser?.email} não tem acesso.`, true);
      signOut(auth);
    } else {
      avisar('Não foi possível ler as marcações. Verifique a internet.', true);
    }
  };
  const parar = [
    onSnapshot(collection(bd, 'ocupacao'), s => {
      ocupacao = s.docs.map(d => ({ id: d.id, ...d.data() }));
      juntar();
    }, falhou),
    onSnapshot(collection(bd, 'detalhes'), s => {
      detalhes = new Map(s.docs.map(d => [d.id, d.data()]));
      juntar();
    }, falhou),
  ];
  pararLeituras = () => parar.forEach(p => p());
}

// Grava ou apaga as duas partes de uma marcação de uma só vez.
async function gravar(id, marcacao) {
  if (!navigator.onLine) throw new Error('Sem ligação à internet.');
  const lote = writeBatch(bd);
  if (marcacao) {
    const { entrada, saida, estado, info } = marcacao;
    lote.set(doc(bd, 'ocupacao', id), { entrada, saida, estado });
    lote.set(doc(bd, 'detalhes', id), info);
  } else {
    lote.delete(doc(bd, 'ocupacao', id));
    lote.delete(doc(bd, 'detalhes', id));
  }
  await lote.commit();
}

// ---------- Interface ----------
function ecra(nome) {
  for (const id of ['entrar', 'gestao']) $(`#${id}`).hidden = id !== nome;
}

let temporizador;
function avisar(texto, erro = false) {
  const aviso = $('#aviso');
  aviso.textContent = texto;
  aviso.className = erro ? 'erro' : '';
  aviso.hidden = false;
  // Com uma janela aberta, o aviso tem de ir para dentro dela para ficar visível.
  ($('#editar').open ? $('#editar') : document.body).append(aviso);
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { aviso.hidden = true; }, erro ? 6000 : 4000);
}

// Evita toques repetidos enquanto trabalha e mostra os erros.
async function ocupar(tarefa) {
  const botoes = [...document.querySelectorAll('button')];
  botoes.forEach(b => { b.disabled = true; });
  document.body.classList.add('a-trabalhar');
  try { await tarefa(); }
  catch (e) { avisar(e.code === 'permission-denied' ? 'Sem permissão para gravar.' : e.message, true); }
  finally {
    botoes.forEach(b => { b.disabled = false; });
    document.body.classList.remove('a-trabalhar');
  }
}

function desenhar() {
  $('#anos').innerHTML = botoesAno(ANOS, ano);
  $('#lista').hidden = vista !== 'lista';
  $('#vistaCalendario').hidden = vista !== 'calendario';

  // Primeiro as que ainda vão acontecer; as que já passaram ficam no fim.
  const passou = m => m.saida <= hoje();
  const doAno = marcacoes.filter(m => m.entrada <= `${ano}-12-31` && m.saida > `${ano}-01-01`)
    .sort((a, b) => passou(a) - passou(b) || a.entrada.localeCompare(b.entrada));
  $('#lista').innerHTML = doAno.map(m => `<li><button type="button" data-id="${esc(m.id)}" class="${passou(m) ? 'passada' : ''}">
    <i class="${esc(m.estado)}"></i><div><strong>${esc(m.info.nome) || 'Sem nome'}</strong>
    <span>${dataCurta(m.entrada)} → ${dataCurta(m.saida)} · ${textoNoites(m.entrada, m.saida)}</span>
    <span>${ESTADOS[m.estado]}${m.info.valor ? ` · ${esc(m.info.valor)} €` : ''}${m.info.sinal ? ` (sinal ${esc(m.info.sinal)} €)` : ''}${passou(m) ? ' · já passou' : ''}</span>${m.info.notas ? `<span class="notas">${esc(m.info.notas)}</span>` : ''}</div></button></li>`).join('')
    || `<li class="cartao centro">Ainda não há marcações em ${ano}.</li>`;

  desenharCalendario($('#calendario'), { ano, marcacoes, detalhes: true, aoTocar: abrirFormulario });
}

function mostrarDuracao(form) {
  const { entrada, saida } = form.elements;
  form.querySelector('.duracao').textContent = entrada.value && saida.value > entrada.value ? textoNoites(entrada.value, saida.value) : '';
}

// Edição numa janela; as marcações novas fazem-se no formulário do topo.
function abrirFormulario(m) {
  emEdicao = m;
  const form = $('#editar form');
  form.reset();
  form.elements.saida.min = '';
  const valores = { entrada: m.entrada, saida: m.saida, estado: m.estado, ...m.info };
  for (const [nome, valor] of Object.entries(valores)) {
    if (form.elements[nome]) form.elements[nome].value = valor;
  }
  mostrarDuracao(form);
  $('#editar').showModal();
}

// Comportamento comum aos dois formulários. existente() devolve a marcação em edição.
function ligarFormulario(form, existente, aoGuardar) {
  const { entrada, saida } = form.elements;
  // Ao escolher a entrada, a saída começa nessa data.
  entrada.onchange = () => {
    saida.min = entrada.value;
    if (!saida.value || saida.value <= entrada.value) saida.value = entrada.value;
    mostrarDuracao(form);
  };
  saida.onchange = () => mostrarDuracao(form);

  form.onsubmit = e => {
    e.preventDefault();
    const { entrada, saida, estado, ...info } = Object.fromEntries(new FormData(form));
    if (saida <= entrada) return avisar('A saída tem de ser depois da entrada.', true);

    const id = existente()?.id ?? crypto.randomUUID();
    const choque = marcacoes.find(m => m.id !== id && sobrepoe(m, { entrada, saida }));
    if (choque && !confirm(`Estas datas sobrepõem-se a ${choque.info.nome || 'outra marcação'} (${dataCurta(choque.entrada)} → ${dataCurta(choque.saida)}). Guardar mesmo assim?`)) return;

    ocupar(async () => {
      await gravar(id, { entrada, saida, estado, info });
      aoGuardar();
      ano = Number(entrada.slice(0, 4));
      desenhar();
      avisar('Guardado.');
    });
  };
}

$('.apagar').onclick = () => {
  const { id, entrada, saida, info } = emEdicao;
  const janela = $('#confirmar');
  janela.querySelector('p').textContent = `${info.nome || 'Sem nome'} · ${dataCurta(entrada)} → ${dataCurta(saida)}`;
  janela.returnValue = ''; // fechar com Esc ou "voltar" não apaga
  janela.onclose = () => { if (janela.returnValue === 'sim') apagar(id); };
  janela.showModal();
};

function apagar(id) {
  ocupar(async () => {
    await gravar(id, null);
    $('#editar').close();
    avisar('Marcação apagada.');
  });
}

$('.cancelar').onclick = () => $('#editar').close();
$('#lista').onclick = e => {
  const alvo = e.target.closest('[data-id]');
  if (alvo) abrirFormulario(marcacoes.find(m => m.id === alvo.dataset.id));
};
$('#anos').onclick = e => {
  if (!e.target.dataset.ano) return;
  ano = Number(e.target.dataset.ano);
  desenhar();
};
document.querySelectorAll('[data-vista]').forEach(botao => {
  botao.onclick = () => {
    vista = botao.dataset.vista;
    document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b === botao));
    desenhar();
  };
});

// ---------- Entrada ----------
$('#google').onclick = async () => {
  const fornecedor = new GoogleAuthProvider();
  fornecedor.setCustomParameters({ prompt: 'select_account' });
  try {
    // Tem de ser chamado logo no toque, senão o telemóvel bloqueia a janela.
    await signInWithPopup(auth, fornecedor);
  } catch (e) {
    if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
    avisar(e.code === 'auth/popup-blocked' ? 'O navegador bloqueou a janela do Google. Permita janelas e tente de novo.'
      : e.code === 'auth/unauthorized-domain' ? 'Este endereço não está autorizado no Firebase.'
        : `Não foi possível entrar (${e.code}).`, true);
  }
};

$('#editar select').innerHTML = Object.entries(ESTADOS).map(([id, nome]) => `<option value="${id}">${nome}</option>`).join('');
$('#legenda').innerHTML = legenda();

const formNovo = $('#novo');
const campos = [...$('#editar form').children].filter(el => el.tagName !== 'H2');
formNovo.append(...campos.map(el => el.cloneNode(true)));
formNovo.querySelector('.apagar').remove();
formNovo.querySelector('.cancelar').remove();
formNovo.querySelector('.principal').classList.add('largo');

ligarFormulario(formNovo, () => null, () => {
  formNovo.reset();
  mostrarDuracao(formNovo);
});
ligarFormulario($('#editar form'), () => emEdicao, () => $('#editar').close());

onAuthStateChanged(auth, utilizador => {
  pararLeituras();
  marcacoes = [];
  formNovo.reset();
  if (utilizador) {
    ouvirDados();
  } else {
    $('#editar').close();
    ecra('entrar');
  }
});
