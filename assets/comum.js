// Código partilhado pelo site público e pelo admin.

// Tipos de marcação. Um dia sem marcação está livre (branco). Cores em style.css.
export const ESTADOS = {
  ocupado: 'Ocupado',
  prereservado: 'Pré-reservado',
};

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// ---------- Datas (sempre texto AAAA-MM-DD, para evitar problemas de fuso horário) ----------
const dois = n => String(n).padStart(2, '0');
const iso = (a, m, d) => `${a}-${dois(m + 1)}-${dois(d)}`;
export const hoje = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); };
export const anoAtual = () => new Date().getFullYear();
export const dataCurta = s => s.split('-').reverse().join('/');
export const noites = (entrada, saida) => Math.round((Date.parse(saida) - Date.parse(entrada)) / 86400000);
export const textoNoites = (entrada, saida) => { const n = noites(entrada, saida); return `${n} ${n === 1 ? 'noite' : 'noites'}`; };
// O dia de saída não conta como ocupado: nesse dia pode entrar outra pessoa.
export const sobrepoe = (a, b) => a.entrada < b.saida && b.entrada < a.saida;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- Calendário ----------
export function legenda() {
  return `<ul class="legenda">${Object.entries(ESTADOS)
    .map(([id, nome]) => `<li><i class="${id}"></i>${nome}</li>`).join('')}</ul>`;
}

export function botoesAno(anos, escolhido) {
  return anos.map(a => `<button type="button" data-ano="${a}" aria-pressed="${a === escolhido}">${a}</button>`).join('');
}

// Desenha os meses do ano para os quais mostrarMes(m) é verdadeiro (0 = Janeiro).
// Com detalhes=true mostra as marcações de cada mês e tocar nelas chama aoTocar(marcacao).
export function desenharCalendario(el, { ano, marcacoes, mostrarMes = () => true, detalhes = false, aoTocar }) {
  const agora = hoje();
  el.innerHTML = MESES.map((nome, m) => {
    if (!mostrarMes(m)) return '';
    const vazios = (new Date(ano, m, 1).getDay() + 6) % 7; // a semana começa à segunda
    const total = new Date(ano, m + 1, 0).getDate();
    let dias = '<span></span>'.repeat(vazios);
    for (let d = 1; d <= total; d++) {
      const data = iso(ano, m, d);
      const marc = marcacoes.find(x => x.entrada <= data && data < x.saida);
      const classes = ['dia', marc?.estado,
        marc?.entrada === data && 'inicio',
        marc && new Date(Date.parse(data) + 86400000).toISOString().slice(0, 10) === marc.saida && 'fim',
        data < agora && 'passado', data === agora && 'hoje'].filter(Boolean).join(' ');
      const titulo = marc ? ESTADOS[marc.estado] : 'Livre';
      dias += marc && detalhes
        ? `<button type="button" class="${esc(classes)}" data-id="${esc(marc.id)}" title="${esc(marc.info?.nome || titulo)}">${d}</button>`
        : `<span class="${esc(classes)}" title="${esc(titulo)}">${d}</span>`;
    }
    dias += '<span></span>'.repeat(42 - vazios - total); // sempre 6 semanas: meses com a mesma altura
    const doMes = detalhes
      ? marcacoes.filter(x => x.entrada <= iso(ano, m, total) && x.saida > iso(ano, m, 1))
          .sort((a, b) => a.entrada.localeCompare(b.entrada))
      : [];
    return `<article class="mes"><h3>${nome}</h3>
      <div class="grelha">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(s => `<b>${s}</b>`).join('')}${dias}</div>
      ${doMes.length ? `<ul class="lista-mes">${doMes.map(x => `<li><button type="button" data-id="${esc(x.id)}">
        <i class="${esc(x.estado)}"></i><span>${dataCurta(x.entrada).slice(0, 5)}–${dataCurta(x.saida).slice(0, 5)}</span>
        <strong>${esc(x.info?.nome) || 'Sem nome'}</strong></button></li>`).join('')}</ul>` : ''}
    </article>`;
  }).join('');
  el.onclick = e => {
    const alvo = e.target.closest('[data-id]');
    if (alvo) aoTocar?.(marcacoes.find(x => x.id === alvo.dataset.id));
  };
}
