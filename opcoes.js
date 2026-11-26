/* global vistoJuntar */
let cfg = null;
let timerSalvo = null;

function salvar() {
  chrome.storage.local.set({ config: cfg }, () => {
    const s = document.getElementById('salvo');
    s.textContent = 'Salvo ✓';
    clearTimeout(timerSalvo);
    timerSalvo = setTimeout(() => { s.textContent = ''; }, 1500);
  });
}

function desenharRespostas() {
  const caixa = document.getElementById('listaRespostas');
  caixa.innerHTML = '';
  cfg.listaRespostas.forEach((r, i) => {
    const linha = document.createElement('div');
    linha.className = 'resp';

    const atalho = document.createElement('input');
    atalho.type = 'text';
    atalho.value = r.atalho;
    atalho.placeholder = '/atalho';
    atalho.addEventListener('input', () => {
      let v = atalho.value.trim().replace(/\s+/g, '');
      if (v && !v.startsWith('/')) v = '/' + v;
      cfg.listaRespostas[i].atalho = v;
      salvar();
    });

    const texto = document.createElement('textarea');
    texto.value = r.texto;
    texto.placeholder = 'Texto que vai entrar no lugar';
    texto.addEventListener('input', () => { cfg.listaRespostas[i].texto = texto.value; salvar(); });

    const apagar = document.createElement('button');
    apagar.className = 'apagar';
    apagar.textContent = '✕';
    apagar.title = 'Apagar esta resposta';
    apagar.addEventListener('click', () => {
      cfg.listaRespostas.splice(i, 1);
      salvar();
      desenharRespostas();
    });

    linha.append(atalho, texto, apagar);
    caixa.appendChild(linha);
  });
}

chrome.storage.local.get({ config: null, ligado: true }, (d) => {
  cfg = vistoJuntar(d.config);
  if (!d.config) cfg.visto = d.ligado !== false;

  for (const el of document.querySelectorAll('[data-chave]')) {
    const k = el.dataset.chave;
    el.checked = !!cfg[k];
    el.addEventListener('change', () => { cfg[k] = el.checked; salvar(); });
  }

  const nome = document.getElementById('nome');
  nome.value = cfg.nome;
  nome.addEventListener('input', () => { cfg.nome = nome.value.trim(); salvar(); });

  for (const k of ['esperaAmarelo', 'esperaVermelho']) {
    const el = document.getElementById(k);
    el.value = cfg[k];
    el.addEventListener('input', () => {
      const n = parseInt(el.value, 10);
      if (n > 0) { cfg[k] = n; salvar(); }
    });
  }

  desenharRespostas();
  document.getElementById('novaResposta').addEventListener('click', () => {
    cfg.listaRespostas.push({ atalho: '/', texto: '' });
    salvar();
    desenharRespostas();
  });
});
