import {
  MESES,
  anoAtual,
  hoje,
  dataCurta,
  textoNoites,
  legenda,
  desenharCalendario
} from './comum.js'
import { lerOcupacao } from './firebase.js'

// Fotografias: images/<prefixo>1.jpg até images/<prefixo><total>.jpg
const GALERIA = [
  { titulo: 'Piscina', prefixo: 'p', total: 2 },
  { titulo: 'Pátios', prefixo: 'pf', total: 6 },
  { titulo: 'Sala e cozinha', prefixo: 's', total: 12 },
  { titulo: 'Quarto 1', prefixo: 'q', total: 5 },
  { titulo: 'Quarto 2', prefixo: 'qd', total: 5 },
  { titulo: 'Casa de banho', prefixo: 'cb', total: 7 },
  { titulo: 'Aldeamento', prefixo: 'a', total: 7 }
]
// Escolha que aparece em primeiro lugar no filtro "Destaques"
const DESTAQUES = ['a5', 'p1', 'pf1', 's1', 'q2', 'qd1', 'cb2', 'pf2']

const $ = s => document.querySelector(s)

// ---------- Fotografias ----------
const FOTOS = GALERIA.flatMap(({ titulo, prefixo, total }) =>
  Array.from({ length: total }, (_, i) => ({
    nome: `${prefixo}${i + 1}`,
    titulo
  }))
)

let visiveis = []

function filtrar (filtro) {
  visiveis =
    filtro === 'Destaques'
      ? DESTAQUES.map(nome => FOTOS.find(f => f.nome === nome))
      : FOTOS.filter(f => f.titulo === filtro)
  $('#filtros').innerHTML = ['Destaques', ...GALERIA.map(g => g.titulo)]
    .map(
      t =>
        `<button type="button" data-filtro="${t}" aria-pressed="${
          t === filtro
        }">${t}</button>`
    )
    .join('')
  $('#galeria').innerHTML = visiveis
    .map(
      (f, i) => `
    <button type="button" data-foto="${i}">
      <img src="images/${f.nome}.jpg" alt="${f.titulo}" loading="lazy"><span>${f.titulo}</span>
    </button>`
    )
    .join('')
}

$('#filtros').onclick = e => {
  const botao = e.target.closest('[data-filtro]')
  if (!botao) return
  filtrar(botao.dataset.filtro)
  $(`[data-filtro="${botao.dataset.filtro}"]`).scrollIntoView({
    inline: 'center',
    block: 'nearest'
  })
}

// Visualizador em ecrã inteiro: desliza com o dedo, setas ou teclado
const fita = $('#fita')
const atual = () => Math.round(fita.scrollLeft / fita.clientWidth)
const contar = () => {
  const i = atual()
  $('#contador').textContent = `${visiveis[i]?.titulo ?? ''} · ${i + 1} / ${
    visiveis.length
  }`
}
const mover = passo =>
  fita.scrollTo({
    left: (atual() + passo) * fita.clientWidth,
    behavior: 'smooth'
  })

$('#galeria').onclick = e => {
  const botao = e.target.closest('[data-foto]')
  if (!botao) return
  fita.innerHTML = visiveis
    .map(
      f => `<img src="images/${f.nome}.jpg" alt="${f.titulo}" loading="lazy">`
    )
    .join('')
  $('#visor').showModal()
  fita.scrollLeft = botao.dataset.foto * fita.clientWidth
  contar()
}
fita.onscroll = contar
$('#fechar').onclick = () => $('#visor').close()
$('#anterior').onclick = () => mover(-1)
$('#seguinte').onclick = () => mover(1)
$('#visor').onkeydown = e => {
  if (e.key === 'ArrowLeft') mover(-1)
  if (e.key === 'ArrowRight') mover(1)
}

filtrar('Destaques')

// ---------- Pedido de orçamento por WhatsApp ----------
const WHATSAPP = '351912158598'
const pedido = $('#orcamento form')
const { entrada, saida } = pedido.elements
entrada.min = saida.min = hoje()
entrada.onchange = () => {
  saida.min = entrada.value || hoje()
  if (saida.value && saida.value <= entrada.value) saida.value = ''
}
saida.onchange = () => saida.setCustomValidity('')
pedido.onsubmit = e => {
  e.preventDefault()
  if (saida.value <= entrada.value) {
    saida.setCustomValidity('A saída tem de ser depois da entrada.')
    saida.reportValidity()
    return
  }
  const mensagem = [
    '*Pedido de orçamento - Golferias*',
    `Nome: ${pedido.elements.nome.value.trim()}`,
    `Entrada: ${dataCurta(entrada.value)}`,
    `Saída: ${dataCurta(saida.value)} (${textoNoites(
      entrada.value,
      saida.value
    )})`
  ].join('\n')
  window.open(
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`,
    '_blank',
    'noopener'
  )
}

// ---------- Calendário: um só ano, nunca antes de 2027 ----------
const ANO = Math.max(anoAtual(), 2027)
let marcacoes = []

// Meses com pouca procura: só aparecem se o cliente pedir
const EPOCA_BAIXA = [
  {
    botao: $('#verInicio'),
    meses: [0, 1, 2],
    setas: ['↓', '↑'],
    aberto: false
  },
  { botao: $('#verFim'), meses: [9, 10, 11], setas: ['↑', '↓'], aberto: false }
]

function desenhar () {
  const desde = ANO === anoAtual() ? new Date().getMonth() : 0 // meses passados não interessam
  const baixa = m => EPOCA_BAIXA.find(g => g.meses.includes(m))
  const haEpocaAlta = MESES.some((_, m) => m >= desde && !baixa(m)) // no fim do ano mostra logo o que resta
  desenharCalendario($('#calendario'), {
    ano: ANO,
    marcacoes,
    mostrarMes: m =>
      m >= desde && (!haEpocaAlta || !baixa(m) || baixa(m).aberto)
  })
  for (const { botao, meses, setas, aberto } of EPOCA_BAIXA) {
    const nomes = meses.filter(m => m >= desde).map(m => MESES[m])
    botao.hidden = !haEpocaAlta || !nomes.length
    // "A e B" com dois meses; "A, B e C" com três ou mais
    const lista = nomes.join(', ').replace(/, ([^,]*)$/, ' e $1')
    botao.textContent = `${aberto ? 'Esconder' : 'Ver'} ${lista} ${
      setas[aberto ? 1 : 0]
    }`
  }
}
EPOCA_BAIXA.forEach(grupo => {
  grupo.botao.onclick = () => {
    grupo.aberto = !grupo.aberto
    desenhar()
  }
})
$('#ano').textContent = ANO
$('#legenda').innerHTML = legenda()

async function carregar () {
  try {
    marcacoes = await lerOcupacao()
    desenhar()
  } catch {
    $('#calendario').innerHTML =
      '<p class="erro">Não foi possível carregar o calendário. Tente recarregar a página.</p>'
  }
}
carregar()

// ---------- Topo: o "sol" sobe e a piscina aparece à medida que se desliza ----------
const cena = $('#cena')
function animarCena () {
  const percurso = (cena.offsetHeight - innerHeight) * 0.85
  cena.style.setProperty(
    '--p',
    Math.min(1, Math.max(0, scrollY / percurso)).toFixed(3)
  )
}
addEventListener('scroll', animarCena, { passive: true })
addEventListener('resize', animarCena)
animarCena()

const observador = new IntersectionObserver(
  entradas =>
    entradas.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visivel')
        observador.unobserve(e.target)
      }
    }),
  { threshold: 0.15 }
)
document.querySelectorAll('.revelar').forEach(el => observador.observe(el))
