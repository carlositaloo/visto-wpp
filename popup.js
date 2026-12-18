/* global vistoJuntar */
const ITENS = [
  { grupo: 'Leitura' },
  { chave: 'visto', ic: '👁', nome: 'Segurar o visto', dica: 'Só fica lida quando responde' },
  { chave: 'apagadas', ic: '🗑', nome: 'Ver mensagens apagadas', dica: 'Só neste Chrome' },
  { chave: 'esconder', ic: '🙈', nome: 'Esconder senhas e CPFs', dica: 'Passe o mouse para ver' },
  { grupo: 'Equipe' },
  { chave: 'assinatura', ic: '✍', nome: 'Assinatura', dica: 'Põe seu nome nas mensagens' },
  { chave: 'assumir', ic: '👤', nome: 'Assumir conversa' },
  { chave: 'retorno', ic: '🔁', nome: 'Dar retorno' },
  { chave: 'analisar', ic: '🔍', nome: 'Analisar' },
  { chave: 'notas', ic: '📝', nome: 'Notas', dica: 'A pessoa não vê' },
  { grupo: 'Organizar' },
  { chave: 'espera', ic: '⏱', nome: 'Tempo de espera' },
  { chave: 'respostas', ic: '⚡', nome: 'Respostas prontas', dica: 'Digite /atalho e Tab' },
  { chave: 'resumo', ic: '📊', nome: 'Resumo do dia' },
];

let cfg = null;

function salvar() { chrome.storage.local.set({ config: cfg }); }

function desenhar() {
  const lista = document.getElementById('lista');
  lista.innerHTML = '';
  for (const it of ITENS) {
    if (it.grupo) {
      const g = document.createElement('div');
      g.className = 'grupo';
      g.textContent = it.grupo;
      lista.appendChild(g);
      continue;
    }
    const linha = document.createElement('label');
    linha.className = 'item';
    const ic = document.createElement('span');
    ic.className = 'ic';
    ic.textContent = it.ic;
    const txt = document.createElement('span');
    txt.className = 'txt';
    txt.textContent = it.nome;
    if (it.dica) {
      const s = document.createElement('small');
      s.textContent = it.dica;
      txt.appendChild(s);
    }
    const chave = document.createElement('span');
    chave.className = 'chave';
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.checked = !!cfg[it.chave];
    caixa.addEventListener('change', () => { cfg[it.chave] = caixa.checked; salvar(); });
    chave.append(caixa, document.createElement('span'));
    linha.append(ic, txt, chave);
    lista.appendChild(linha);
  }
}

chrome.storage.local.get({ config: null, ligado: true }, (d) => {
  cfg = vistoJuntar(d.config);
  if (!d.config) cfg.visto = d.ligado !== false;
  desenhar();
});

document.getElementById('config').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('versao').textContent = 'Versão ' + chrome.runtime.getManifest().version;
