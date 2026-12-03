// Roda dentro do WhatsApp Web.
// Funções extras para a equipe. Cada uma liga e desliga nas Configurações.
(function () {
  const TAG = '[Visto - extras]';
  let cfg = { visto: true };

  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.origem === 'visto-ext' && e.data.config) {
      cfg = e.data.config;
    }
  });
  setTimeout(() => window.postMessage({ origem: 'visto-pagina', pedir: true }, '*'), 1500);

  // ---------- Ajudantes ----------
  function mod(nome) {
    try { return window.require && window.require(nome); } catch (_) { return null; }
  }
  function listaDe(col) {
    if (!col) return [];
    if (col.getModelsArray) return col.getModelsArray();
    return col.models || [];
  }
  function todasConversas() {
    const m = mod('WAWebChatCollection');
    return listaDe(m && (m.ChatCollection || m.default));
  }
  function idDe(chat) {
    try { return chat.id._serialized || String(chat.id); } catch (_) { return null; }
  }
  function limpar(t) {
    return (t || '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  }
  function tituloDe(chat) {
    try {
      return limpar(chat.formattedTitle || chat.name || (chat.contact && (chat.contact.name || chat.contact.pushname)) || '');
    } catch (_) { return ''; }
  }
  function mensagens(chat) {
    try { return listaDe(chat.msgs); } catch (_) { return []; }
  }
  function ultimaMsg(chat) {
    const l = mensagens(chat);
    for (let i = l.length - 1; i >= 0; i--) {
      const m = l[i];
      // Pula avisos do sistema (sem texto e sem mídia, tipo "e2e_notification").
      if (m && m.id && !/notification|gp2|e2e|revoked/.test(String(m.type || ''))) return m;
    }
    return null;
  }
  function chatAberto() {
    const ativo = todasConversas().find((c) => c.active);
    if (ativo) return ativo;
    const topo = document.querySelector('#main header span[title], #main header span[dir="auto"]');
    const t = topo && limpar(topo.getAttribute('title') || topo.textContent);
    return t ? todasConversas().find((c) => tituloDe(c) === t) : null;
  }
  function trocar(objeto, nomeFn, criar) {
    const original = objeto && objeto[nomeFn];
    if (typeof original !== 'function' || original.__recursosExt) return !!(original && original.__recursosExt);
    const nova = criar(original);
    nova.__recursosExt = true;
    // Copia as marcas do outro script, para ele não achar que perdeu a troca dele.
    if (original.__vistoExt) { nova.__vistoExt = true; nova.__vistoOriginal = original.__vistoOriginal; }
    try { objeto[nomeFn] = nova; } catch (_) {}
    if (objeto[nomeFn] !== nova) {
      try { Object.defineProperty(objeto, nomeFn, { value: nova, writable: true, configurable: true }); } catch (_) {}
    }
    const ok = objeto[nomeFn] === nova;
    console.log(TAG, nomeFn, ok ? 'instalado' : 'NÃO instalado');
    return ok;
  }

  // CSS das funções
  const estilo = document.createElement('style');
  estilo.textContent = `
    .vxBorrado { filter: blur(5px); transition: filter .15s; }
    .vxBorrado:hover { filter: none; }
    .vxChip { position:absolute; right:72px; top:13px; z-index:5; pointer-events:none;
      font-size:11px; font-weight:600; line-height:16px; padding:0 6px; border-radius:8px;
      background:#2a3942; color:#aebac1; font-family:inherit; white-space:nowrap; }
    .vxChip.amarelo { background:#f7c948; color:#111b21; }
    .vxChip.vermelho { background:#f15c6d; color:#111b21; }
    .vxChip.retorno { background:#a78bfa; color:#111b21; }
    .vxBotao.retorno { background:#a78bfa; color:#111b21; }
    .vxChip.analisar { background:#53bdeb; color:#111b21; }
    .vxBotao.analisar { background:#53bdeb; color:#111b21; }
    .vxBotao.nota { background:#f7c948; color:#111b21; }
    .vxApagada { margin-top:4px; padding:4px 8px; border-left:3px solid #f15c6d; border-radius:4px;
      background:rgba(241,92,109,.12); color:#e9edef; font-size:13px; font-style:italic; white-space:pre-wrap; }
    .vxFaixaNota { position:absolute; left:50%; transform:translateX(-50%); z-index:60; max-width:70%;
      background:#f7c948; color:#111b21; font-size:13px; padding:6px 12px; border-radius:8px;
      box-shadow:0 1px 3px rgba(11,20,26,.4); cursor:pointer; white-space:pre-wrap; font-family:inherit; }
    .vxResumo { position:fixed; z-index:9999; cursor:help;
      background:#202c33; color:#e9edef; font-size:12px; padding:4px 10px; border-radius:12px;
      box-shadow:0 1px 3px rgba(11,20,26,.4); font-family:inherit; }
    .vxLida { position:absolute; right:16px; bottom:70px; z-index:999; border:0; border-radius:12px;
      padding:3px 10px; cursor:pointer; font-weight:600; font-size:11.5px; font-family:inherit;
      background:#00a884; color:#111b21; box-shadow:0 1px 3px rgba(11,20,26,.4); opacity:.9; }
    .vxLida:hover { background:#06cf9c; opacity:1; }
    .vxTopo { position:absolute; right:250px; top:50%; transform:translateY(-50%); z-index:50;
      display:flex; gap:6px; }
    .vxBotao { border:0; border-radius:12px; padding:3px 10px; font-size:11.5px; font-weight:600;
      cursor:pointer; font-family:inherit; background:#00a884; color:#111b21; }
    .vxBotao.meu { background:#2a3942; color:#e9edef; }
    .vxBotao:hover { filter:brightness(1.15); }
    .vxBotao:disabled { cursor:default; filter:none; }
    .vxSugestoes { position:absolute; left:60px; bottom:64px; z-index:999; min-width:260px; max-width:520px;
      background:#233138; color:#e9edef; border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,.5);
      font-size:13px; overflow:hidden; font-family:inherit; }
    .vxSugestoes div { padding:6px 12px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .vxSugestoes div.ativa, .vxSugestoes div:hover { background:#2a3942; }
    .vxSugestoes b { color:#00a884; margin-right:8px; }
  `;
  (document.head || document.documentElement).appendChild(estilo);

  // ---------- 1) Assinatura ----------
  function prefixo() {
    return cfg.assinatura && cfg.nome ? '*' + cfg.nome + ':*\n' : '';
  }
  function expandirAtalho(texto) {
    if (!cfg.respostas || typeof texto !== 'string') return texto;
    const t = texto.trim().toLowerCase();
    if (!t.startsWith('/')) return texto;
    const r = (cfg.listaRespostas || []).find((x) => x.atalho && x.texto && x.atalho.toLowerCase() === t);
    return r ? r.texto : texto;
  }
  function assinar(texto) {
    // Notas vão para a conversa "Você": não assina nem troca atalho.
    if (typeof texto === 'string' && texto.startsWith(NOTA_TAG)) return texto;
    // Plano B das respostas prontas: se mandou só "/sair", troca pelo texto na hora de enviar.
    texto = expandirAtalho(texto);
    const p = prefixo();
    if (!p || typeof texto !== 'string' || !texto.trim() || texto.startsWith(p)) return texto;
    return p + texto;
  }
  function instalarAssinatura() {
    let ok = false;
    const t = mod('WAWebSendTextMsgChatAction');
    if (t) {
      ok = trocar(t, 'sendTextMsgToChat', (orig) => function (chat, texto, ...resto) {
        return orig.call(this, chat, assinar(texto), ...resto);
      }) || ok;
    }
    const m = mod('WAWebSendMsgChatAction');
    if (m) {
      ok = trocar(m, 'addAndSendMsgToChat', (orig) => function (chat, msg, ...resto) {
        try {
          if (msg && msg.type === 'chat' && typeof msg.body === 'string') msg.body = assinar(msg.body);
        } catch (_) {}
        return orig.call(this, chat, msg, ...resto);
      }) || ok;
    }
    return ok;
  }

  // ---------- 2) Assumir conversa (etiqueta) ----------
  let colEtiquetas = null;
  function etiquetas() {
    if (colEtiquetas) return colEtiquetas;
    const tenta = (m) => {
      if (!m) return null;
      for (const k of ['LabelCollection', 'LabelCollectionImpl', 'default']) {
        const v = m[k];
        if (v && typeof v.addOrRemoveLabels === 'function') return v;
      }
      return typeof m.addOrRemoveLabels === 'function' ? m : null;
    };
    colEtiquetas = tenta(mod('WAWebLabelCollection'));
    if (!colEtiquetas) {
      try {
        const mapa = window.require('__debug').modulesMap;
        for (const nome of Object.keys(mapa)) {
          if (!/^WA.*Label.*Collection/.test(nome)) continue;
          colEtiquetas = tenta(mod(nome));
          if (colEtiquetas) break;
        }
      } catch (_) {}
    }
    return colEtiquetas;
  }
  function nomeEtiqueta() { return 'Atendendo ' + cfg.nome; }
  function igual(a, b) { return limpar(a).toLowerCase() === limpar(b).toLowerCase(); }
  function acharEtiqueta(nome) {
    return listaDe(etiquetas()).find((l) => igual(l.name || '', nome)) || null;
  }
  function quemAtende(chat) {
    const ids = ((chat && chat.labels) || []).map(String);
    if (!ids.length) return null;
    for (const l of listaDe(etiquetas())) {
      if (ids.includes(String(l.id)) && /^Atendendo /i.test(limpar(l.name || ''))) return limpar(l.name).replace(/^Atendendo /i, '');
    }
    return null;
  }
  // No WhatsApp normal, as "Listas" (Favoritos, Grupos, +) são etiquetas por dentro.
  let acaoCriar = null;
  function acharAcaoCriar() {
    if (acaoCriar) return acaoCriar;
    try {
      const mapa = window.require('__debug').modulesMap;
      for (const nome of Object.keys(mapa)) {
        if (!/^WAWeb.*Label/.test(nome)) continue;
        const m = mod(nome);
        if (m && typeof m.labelAddAction === 'function') { acaoCriar = m.labelAddAction; break; }
      }
    } catch (_) {}
    return acaoCriar;
  }
  async function criarEtiqueta(col, nome) {
    let cor = null;
    try { cor = col.getNextAvailableColor ? await col.getNextAvailableColor() : null; } catch (_) {}
    const jeitos = [];
    const acao = acharAcaoCriar();
    if (acao) {
      jeitos.push(() => acao(nome, cor));
      jeitos.push(() => acao(nome, null));
    }
    if (typeof col.addNewLabel === 'function') jeitos.push(() => col.addNewLabel(nome, cor || 0));
    for (const j of jeitos) {
      try { await j(); } catch (err) { console.warn(TAG, 'criar etiqueta: tentativa falhou', err); }
      for (let i = 0; i < 8; i++) {
        await new Promise((r) => setTimeout(r, 300));
        const et = acharEtiqueta(nome);
        if (et) return et;
      }
    }
    return null;
  }
  async function alternarAssumir(chat) {
    const col = etiquetas();
    if (!col) { alert('Não achei as listas do WhatsApp. Veja o Console (F12).'); return; }
    if (!cfg.nome) { alert('Coloque seu nome nas Configurações da extensão.'); return; }
    let et = acharEtiqueta(nomeEtiqueta());
    if (!et) et = await criarEtiqueta(col, nomeEtiqueta());
    if (!et) {
      console.warn(TAG, 'etiquetas que existem:', listaDe(col).map((l) => l.name));
      alert(
        'Não consegui criar a lista sozinho.\n\n' +
        'Crie uma vez no WhatsApp:\n' +
        '1. Em cima da lista de conversas, clique no "+" (do lado de Grupos).\n' +
        '2. Crie uma lista com o nome exato: ' + nomeEtiqueta() + '\n' +
        '3. Pode deixar a lista vazia e salvar.\n\n' +
        'Depois clique em Assumir de novo.'
      );
      return;
    }
    const jaTem = ((chat.labels) || []).map(String).includes(String(et.id));
    try {
      await col.addOrRemoveLabels([{ id: et.id, type: jaTem ? 'remove' : 'add' }], [chat]);
    } catch (err) {
      console.warn(TAG, 'etiqueta falhou', err);
      alert('Não consegui mudar a etiqueta. Veja o Console (F12).');
    }
  }
  // Caixinha no topo da conversa com os botões "Encerrar" e "Assumir".
  function caixaTopo(header) {
    let c = document.querySelector('.vxTopo');
    if (c && header.contains(c)) return c;
    if (c) c.remove();
    c = document.createElement('div');
    c.className = 'vxTopo';
    if (getComputedStyle(header).position === 'static') header.style.position = 'relative';
    header.appendChild(c);
    return c;
  }
  function botaoNa(caixa, classe, aoClicar) {
    let b = caixa.querySelector('.' + classe);
    if (!b) {
      b = document.createElement('button');
      b.className = 'vxBotao ' + classe;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const c = chatAberto();
        if (c) aoClicar(c);
      });
      caixa.appendChild(b);
    }
    return b;
  }
  function tirar(caixa, classe) {
    const b = caixa && caixa.querySelector('.' + classe);
    if (b) b.remove();
  }
  // Botão único "Marcar como lida": manda o visto e encerra a conversa (para o relógio).
  function botaoLida() {
    const main = document.getElementById('main');
    let b = document.querySelector('.vxLida');
    const chat = main && chatAberto();
    const id = chat && idDe(chat);
    const ve = window.vistoExt;
    const segurada = !!(id && ve && cfg.visto !== false && ve.segurado(id));
    const esperando = !!(chat && cfg.espera && minutosEsperando(chat) !== null);
    if (!segurada && !esperando) { if (b) b.remove(); return; }
    if (!b || !main.contains(b)) {
      if (b) b.remove();
      b = document.createElement('button');
      b.className = 'vxLida';
      b.textContent = 'Marcar como lida';
      b.title = 'Manda o visto e encerra a conversa (para o relógio).';
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const c = chatAberto();
        if (!c) return;
        b.remove();
        try { if (window.vistoExt) window.vistoExt.liberar(c); } catch (_) {}
        if (cfg.espera && !estaEncerrada(c)) await alternarEncerrar(c);
      });
      if (getComputedStyle(main).position === 'static') main.style.position = 'relative';
      main.appendChild(b);
    }
  }
  function botoesTopo() {
    botaoLida();
    const header = document.querySelector('#main header');
    const chat = header && chatAberto();
    if (!chat || (!cfg.assumir && !cfg.espera && !cfg.retorno && !cfg.analisar && !cfg.notas)) {
      const c = document.querySelector('.vxTopo');
      if (c) c.remove();
      return;
    }
    const caixa = caixaTopo(header);

    // O "Encerrar" virou o botão "Marcar como lida" (embaixo), que faz as duas coisas.
    tirar(caixa, 'vxEncerrar');

    if (cfg.assumir) {
      const b = botaoNa(caixa, 'vxAssumir', (c) => alternarAssumir(c));
      const quem = quemAtende(chat);
      const meu = quem && igual(quem, cfg.nome);
      const texto = meu ? 'Atendendo: você ✕' : quem ? 'Atendendo: ' + quem : 'Assumir';
      if (b.textContent !== texto) b.textContent = texto;
      b.classList.toggle('meu', !!quem);
      b.title = meu ? 'Clique para soltar a conversa' : quem ? 'Outra pessoa já assumiu' : 'Põe a etiqueta com seu nome';
      b.disabled = !!quem && !meu;
    } else tirar(caixa, 'vxAssumir');

    // Categorias (Dar retorno, Analisar): cada uma põe numa lista que todos da equipe veem.
    for (const cat of CATEGORIAS) {
      if (cfg[cat.chave]) {
        const b = botaoNa(caixa, cat.classe, (c) => alternarCategoria(cat, c));
        const esta = naLista(chat, cat.lista);
        const texto = esta ? cat.lista + ' ✕' : cat.lista;
        if (b.textContent !== texto) b.textContent = texto;
        b.classList.toggle(cat.cor, esta);
        b.title = esta ? cat.dicaTirar : cat.dicaPor;
      } else tirar(caixa, cat.classe);
    }

    // Nota: botão 📝 no topo da conversa.
    if (cfg.notas && !ehConversaVoce(chat)) {
      const b = botaoNa(caixa, 'vxNota', (c) => editarNota(c));
      const tem = !!notaDe(chat);
      const texto = tem ? '📝 Nota' : '📝 + Nota';
      if (b.textContent !== texto) b.textContent = texto;
      b.classList.toggle('nota', tem);
      b.title = tem ? 'Editar a nota desta pessoa' : 'Criar uma nota sobre esta pessoa (ela não vê)';
    } else tirar(caixa, 'vxNota');
  }

  // ---------- Notas ----------
  // Ficam como mensagens na conversa "Você" (a conta com ela mesma).
  // Todos os aparelhos da conta veem. O cliente nunca vê.
  // Formato:  📝 NOTA <id da conversa>
  //           <texto>
  const NOTA_TAG = '📝 NOTA ';
  const NOTA_APAGADA = '(nota apagada)';
  const CHAVE_NOTAS = 'vxNotas';
  let notas = {}; // id -> { texto, t }
  try { notas = JSON.parse(localStorage.getItem(CHAVE_NOTAS) || '{}') || {}; } catch (_) {}
  function salvarNotas() {
    try { localStorage.setItem(CHAVE_NOTAS, JSON.stringify(notas)); } catch (_) {}
  }
  function meusIds() {
    const ids = new Set();
    for (const nome of ['WAWebUserPrefsMeUser', 'WAWebMeUser']) {
      const m = mod(nome);
      if (!m) continue;
      for (const f of ['getMaybeMeUser', 'getMeUser', 'getMaybeMePnUser', 'getMaybeMeLidUser', 'getMeLidUser', 'getMePnUser']) {
        try {
          const w = typeof m[f] === 'function' && m[f]();
          if (w && w.user) ids.add(String(w.user));
        } catch (_) {}
      }
    }
    return ids;
  }
  let voceGuardada = null;
  function ehConversaVoce(chat) {
    if (!chat || !chat.id) return false;
    if (voceGuardada && chat === voceGuardada) return true;
    try {
      if (chat.isSelf || chat.id.isSelf || (chat.contact && chat.contact.isMe)) return true;
      if (meusIds().has(String(chat.id.user))) return true;
    } catch (_) {}
    return false;
  }
  function conversaVoce() {
    if (voceGuardada) return voceGuardada;
    const todas = todasConversas();
    let c = todas.find((x) => ehConversaVoce(x));
    // Plano B: na lista, a conversa da conta aparece com "(você)" no nome.
    if (!c) {
      const lado = document.getElementById('pane-side');
      const el = lado && Array.from(lado.querySelectorAll('span[title], span[dir="auto"]'))
        .find((s) => /\((você|voce|you)\)\s*$/i.test(limpar(s.getAttribute('title') || s.textContent)));
      if (el) {
        const nome = limpar(el.getAttribute('title') || el.textContent).replace(/\s*\((você|voce|you)\)\s*$/i, '');
        c = todas.find((x) => tituloDe(x) === nome || tituloDe(x).replace(/\s*\((você|voce|you)\)\s*$/i, '') === nome);
      }
    }
    if (c) voceGuardada = c;
    return c || null;
  }
  // Lê as notas das mensagens da conversa "Você". A mais nova de cada pessoa vale.
  function lerNotas() {
    const voce = conversaVoce();
    if (!voce) return;
    let mudou = false;
    for (const m of mensagens(voce)) {
      const corpo = String((m && m.body) || '');
      if (!corpo.startsWith(NOTA_TAG)) continue;
      const fim = corpo.indexOf('\n');
      const id = (fim > 0 ? corpo.slice(NOTA_TAG.length, fim) : corpo.slice(NOTA_TAG.length)).trim();
      const texto = fim > 0 ? corpo.slice(fim + 1).trim() : '';
      const t = Number(m.t) || 0;
      if (!id) continue;
      const atual = notas[id];
      if (!atual || t > atual.t) {
        notas[id] = { texto: texto === NOTA_APAGADA ? '' : texto, t };
        mudou = true;
      }
    }
    if (mudou) salvarNotas();
  }
  function notaDe(chat) {
    const id = idDe(chat);
    const n = id && notas[id];
    return n && n.texto ? n.texto : '';
  }
  async function enviarNota(chat, texto) {
    const voce = conversaVoce();
    if (!voce) {
      alert(
        'Não achei a conversa "Você".\n\n' +
        '1. Clique no botão de nova conversa (o "+" verde em cima).\n' +
        '2. Escolha o primeiro contato: o seu número, "(você)".\n' +
        '3. Mande qualquer mensagem, por exemplo: notas\n\n' +
        'Depois tente a nota de novo.'
      );
      return false;
    }
    const m = mod('WAWebSendTextMsgChatAction');
    if (!m || typeof m.sendTextMsgToChat !== 'function') {
      alert('Não consegui mandar a nota. Veja o Console (F12).');
      return false;
    }
    const id = idDe(chat);
    const corpo = NOTA_TAG + id + '\n' + (texto || NOTA_APAGADA);
    try {
      await m.sendTextMsgToChat(voce, corpo, {});
      notas[id] = { texto: texto || '', t: Math.floor(Date.now() / 1000) };
      salvarNotas();
      return true;
    } catch (err) {
      console.warn(TAG, 'nota falhou', err);
      alert('Não consegui mandar a nota. Veja o Console (F12).');
      return false;
    }
  }
  async function editarNota(chat) {
    const atual = notaDe(chat);
    const novo = prompt(
      'Nota sobre ' + (tituloDe(chat) || 'esta pessoa') + '\n' +
      'Ela não vê. A equipe vê. Deixe vazio para apagar.\n' +
      'Não guarde senhas aqui.',
      atual
    );
    if (novo === null) return; // cancelou
    const limpo = novo.trim();
    if (limpo === atual) return;
    await enviarNota(chat, limpo);
  }
  // Faixa amarela com a nota, no topo da conversa.
  function faixaNota() {
    const main = document.getElementById('main');
    let f = document.querySelector('.vxFaixaNota');
    const chat = main && cfg.notas && chatAberto();
    const texto = chat && !ehConversaVoce(chat) ? notaDe(chat) : '';
    if (!texto) { if (f) f.remove(); return; }
    const header = main.querySelector('header');
    if (!f || !main.contains(f)) {
      if (f) f.remove();
      f = document.createElement('div');
      f.className = 'vxFaixaNota';
      f.title = 'Clique para editar a nota';
      f.addEventListener('click', () => { const c = chatAberto(); if (c) editarNota(c); });
      if (getComputedStyle(main).position === 'static') main.style.position = 'relative';
      main.appendChild(f);
    }
    const t = '📝 ' + texto;
    if (f.textContent !== t) f.textContent = t;
    f.style.top = ((header && header.offsetHeight) || 60) + 6 + 'px';
  }

  // ---------- Categorias ----------
  const CATEGORIAS = [
    {
      chave: 'retorno', lista: 'Dar retorno', classe: 'vxRetorno', cor: 'retorno', icone: '🔁 retorno',
      dicaPor: 'Passou para o analista? Marque para lembrar de dar a resposta.',
      dicaTirar: 'Já está esperando retorno. Clique quando já deu a resposta.',
    },
    {
      chave: 'analisar', lista: 'Analisar', classe: 'vxAnalisar', cor: 'analisar', icone: '🔍 analisar',
      dicaPor: 'Caso para olhar com calma depois.',
      dicaTirar: 'Já está para analisar. Clique quando terminar.',
    },
  ];
  const CHAVE_CAT = 'vxCategoriaDesde';
  let catDesde = {}; // 'lista|id' -> segundos
  try {
    catDesde = JSON.parse(localStorage.getItem(CHAVE_CAT) || '{}') || {};
    // Traz o que foi salvo na versão antiga do Dar retorno.
    const velho = JSON.parse(localStorage.getItem('vxRetornoDesde') || '{}') || {};
    for (const k of Object.keys(velho)) if (!catDesde['Dar retorno|' + k]) catDesde['Dar retorno|' + k] = velho[k];
  } catch (_) {}
  function salvarCat() {
    try { localStorage.setItem(CHAVE_CAT, JSON.stringify(catDesde)); } catch (_) {}
  }
  async function alternarCategoria(cat, chat) {
    const id = idDe(chat);
    if (!id) return;
    const esta = naLista(chat, cat.lista);
    const ok = await mudarLista(chat, cat.lista, !esta);
    if (!ok) {
      alert(
        'Não consegui criar a lista sozinho.\n\n' +
        '1. Em cima da lista de conversas, clique no "+" (do lado de Grupos).\n' +
        '2. Crie uma lista com o nome exato: ' + cat.lista + '\n' +
        '3. Pode deixar vazia e salvar.\n\n' +
        'Depois clique em ' + cat.lista + ' de novo.'
      );
      return;
    }
    const k = cat.lista + '|' + id;
    if (esta) delete catDesde[k];
    else catDesde[k] = Math.floor(Date.now() / 1000);
    salvarCat();
  }
  function textoCategoria(cat, chat) {
    if (!naLista(chat, cat.lista)) return null;
    const k = cat.lista + '|' + idDe(chat);
    if (!catDesde[k]) { catDesde[k] = Math.floor(Date.now() / 1000); salvarCat(); }
    const min = Math.max(0, Math.floor((Date.now() / 1000 - catDesde[k]) / 60));
    return cat.icone + ' ' + textoTempo(min);
  }

  // ---------- Encerradas ----------
  // Fica na lista "Encerradas" do WhatsApp, que aparece para todos da conta.
  // Se o cliente mandar mensagem nova, a conversa sai da lista sozinha.
  const LISTA_ENC = 'Encerradas';
  const CHAVE_ENC = 'vxEncerradas';
  let encerradas = {}; // id -> horário (segundos) da última mensagem quando foi encerrada
  try { encerradas = JSON.parse(localStorage.getItem(CHAVE_ENC) || '{}') || {}; } catch (_) {}
  function salvarEnc() {
    const limite = Date.now() / 1000 - 30 * 86400;
    for (const k of Object.keys(encerradas)) if (encerradas[k] < limite) delete encerradas[k];
    try { localStorage.setItem(CHAVE_ENC, JSON.stringify(encerradas)); } catch (_) {}
  }
  function naLista(chat, nome) {
    const et = acharEtiqueta(nome);
    return !!(et && ((chat && chat.labels) || []).map(String).includes(String(et.id)));
  }
  async function mudarLista(chat, nome, colocar) {
    const col = etiquetas();
    if (!col) return false;
    let et = acharEtiqueta(nome);
    if (!et && colocar) et = await criarEtiqueta(col, nome);
    if (!et) return false;
    try {
      await col.addOrRemoveLabels([{ id: et.id, type: colocar ? 'add' : 'remove' }], [chat]);
      return true;
    } catch (err) {
      console.warn(TAG, 'mudar lista falhou', nome, err);
      return false;
    }
  }
  const reabrindo = new Set();
  // Uma vez só: manda para a lista "Encerradas" o que foi encerrado antes, só neste computador.
  let migrado = localStorage.getItem('vxEncMigrado') === '1';
  let migrando = false;
  async function migrar(conversas) {
    if (migrado || migrando || !cfg.espera) return;
    const lista = acharEtiqueta(LISTA_ENC);
    if (!lista) return;
    migrando = true;
    try {
      const col = etiquetas();
      const mandar = conversas.filter((c) => {
        const id = idDe(c);
        if (!id || encerradas[id] === undefined || naLista(c, LISTA_ENC)) return false;
        const m = ultimaMsg(c);
        return !(m && m.id && !m.id.fromMe && (Number(m.t) || 0) > encerradas[id]);
      });
      if (mandar.length) await col.addOrRemoveLabels([{ id: lista.id, type: 'add' }], mandar);
      console.log(TAG, 'encerradas enviadas para a lista:', mandar.length);
      migrado = true;
      localStorage.setItem('vxEncMigrado', '1');
    } catch (err) {
      console.warn(TAG, 'migrar encerradas falhou', err);
    } finally {
      migrando = false;
    }
  }
  function estaEncerrada(chat) {
    const id = idDe(chat);
    if (!id) return false;
    const m = ultimaMsg(chat);
    const tUltima = Number(m && m.t) || 0;
    const compartilhada = naLista(chat, LISTA_ENC);
    if (compartilhada && encerradas[id] === undefined) {
      // Um colega encerrou: guarda a última mensagem que existia nesse momento.
      encerradas[id] = tUltima;
      salvarEnc();
    }
    const t = encerradas[id];
    if (t === undefined) return false;
    const chegouNova = m && m.id && !m.id.fromMe && tUltima > t;
    if (!chegouNova) {
      if (compartilhada) return true;
      const lista = acharEtiqueta(LISTA_ENC);
      if (!lista) return true; // sem a lista no WhatsApp: vale só neste computador
      if (!migrado) return true; // ainda vai mandar para a lista (veja migrar())
      // Está fora da lista: alguém reabriu em outro computador.
      delete encerradas[id];
      salvarEnc();
      return false;
    }
    // O cliente mandou mensagem nova: reabre para todos.
    delete encerradas[id];
    salvarEnc();
    if (compartilhada && !reabrindo.has(id)) {
      reabrindo.add(id);
      mudarLista(chat, LISTA_ENC, false).finally(() => reabrindo.delete(id));
    }
    return false;
  }
  async function alternarEncerrar(chat) {
    const id = idDe(chat);
    if (!id) return;
    if (estaEncerrada(chat)) {
      delete encerradas[id];
      salvarEnc();
      await mudarLista(chat, LISTA_ENC, false);
      return;
    }
    const m = ultimaMsg(chat);
    encerradas[id] = Number(m && m.t) || Math.floor(Date.now() / 1000);
    salvarEnc();
    const ok = await mudarLista(chat, LISTA_ENC, true);
    if (!ok) {
      alert(
        'Encerrei só no seu computador. Para os colegas verem também:\n\n' +
        '1. Em cima da lista de conversas, clique no "+" (do lado de Grupos).\n' +
        '2. Crie uma lista com o nome exato: ' + LISTA_ENC + '\n' +
        '3. Pode deixar vazia e salvar.\n\n' +
        'Depois clique em Encerrar de novo.'
      );
    }
  }

  // ---------- 3) Tempo de espera + quem atende, na lista ----------
  function minutosEsperando(chat) {
    const m = ultimaMsg(chat);
    if (!m || !m.id || m.id.fromMe) return null;
    if (estaEncerrada(chat)) return null;
    const t = Number(m.t) || 0;
    if (!t) return null;
    return Math.max(0, Math.floor((Date.now() / 1000 - t) / 60));
  }
  function textoTempo(min) {
    if (min < 60) return min + ' min';
    if (min < 60 * 24) return Math.floor(min / 60) + ' h';
    return Math.floor(min / 1440) + ' d';
  }
  function linhasDaLista(lado) {
    let l = Array.from(lado.querySelectorAll('[role="listitem"], [role="row"]'));
    return l.filter((x) => !l.some((o) => o !== x && o.contains(x)));
  }
  function nomesDaLinha(linha) {
    const s = new Set();
    for (const el of linha.querySelectorAll('span[title], span[dir="auto"]')) {
      const t = limpar(el.getAttribute('title') || el.textContent);
      if (t) s.add(t);
    }
    return s;
  }
  function pintarLista(porTitulo) {
    const lado = document.getElementById('pane-side');
    if (!lado) return;
    for (const linha of linhasDaLista(lado)) {
      let chat = null;
      for (const n of nomesDaLinha(linha)) { if (porTitulo.has(n)) { chat = porTitulo.get(n); break; } }
      let chip = linha.querySelector('.vxChip');
      const partes = [];
      let cor = '';
      if (chat && cfg.notas && notaDe(chat)) partes.push('📝');
      for (const cat of CATEGORIAS) {
        if (!chat || !cfg[cat.chave]) continue;
        const r = textoCategoria(cat, chat);
        if (r) { partes.push(r); if (!cor) cor = cat.cor; }
      }
      if (chat && cfg.assumir) {
        const quem = quemAtende(chat);
        if (quem) partes.push('👤 ' + (quem === cfg.nome ? 'você' : quem));
      }
      if (chat && cfg.espera) {
        const min = minutosEsperando(chat);
        if (min !== null && min < 60 * 24 * 7) {
          partes.push('⏱ ' + textoTempo(min));
          if (min >= (cfg.esperaVermelho || 60)) cor = 'vermelho';
          else if (min >= (cfg.esperaAmarelo || 15)) cor = 'amarelo';
        }
      }
      if (!partes.length) { if (chip) chip.remove(); continue; }
      if (!chip) {
        chip = document.createElement('span');
        chip.className = 'vxChip';
        if (getComputedStyle(linha).position === 'static') linha.style.position = 'relative';
        linha.appendChild(chip);
      }
      const t = partes.join(' · ');
      if (chip.textContent !== t) chip.textContent = t;
      chip.className = 'vxChip' + (cor ? ' ' + cor : '');
    }
  }

  // ---------- 4) Respostas prontas ----------
  let caixaSug = null;
  let sugestoes = [];
  let sugAtiva = 0;
  function campoMensagem() {
    return document.querySelector('#main footer div[contenteditable="true"]');
  }
  function fecharSug() {
    if (caixaSug) caixaSug.remove();
    caixaSug = null;
    sugestoes = [];
  }
  function selecionarTudo(campo) {
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(campo);
    sel.removeAllRanges();
    sel.addRange(r);
  }
  function colar(campo, texto) {
    const dt = new DataTransfer();
    dt.setData('text/plain', texto);
    campo.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }
  // O WhatsApp usa um editor (Lexical) que só vê a seleção um pouco depois.
  // Por isso: seleciona, espera, troca. Confere e, se sobrou o atalho, tenta de novo.
  function inserir(texto) {
    const campo = campoFocado() || campoMensagem();
    fecharSug();
    if (!campo) return;
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const certo = () => norm(textoDigitado(campo)) === norm(texto);
    const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      const jeitos = [
        () => document.execCommand('insertText', false, texto),
        () => colar(campo, texto),
        () => { document.execCommand('delete', false, null); return document.execCommand('insertText', false, texto); },
      ];
      for (const j of jeitos) {
        campo.focus();
        selecionarTudo(campo);
        await esperar(40); // deixa o editor perceber a seleção
        try { j(); } catch (_) {}
        await esperar(80);
        if (certo()) return;
      }
      console.warn(TAG, 'resposta pronta: o campo ficou diferente do esperado');
    })();
  }
  function mostrarSug(lista) {
    const main = document.getElementById('main');
    if (!main) return;
    if (!caixaSug) {
      caixaSug = document.createElement('div');
      caixaSug.className = 'vxSugestoes';
      if (getComputedStyle(main).position === 'static') main.style.position = 'relative';
      main.appendChild(caixaSug);
    }
    sugestoes = lista;
    sugAtiva = Math.min(sugAtiva, lista.length - 1);
    caixaSug.innerHTML = '';
    lista.forEach((r, i) => {
      const d = document.createElement('div');
      if (i === sugAtiva) d.className = 'ativa';
      const b = document.createElement('b');
      b.textContent = r.atalho;
      d.append(b, document.createTextNode(r.texto.replace(/\s+/g, ' ')));
      d.addEventListener('mousedown', (e) => { e.preventDefault(); inserir(r.texto); });
      caixaSug.appendChild(d);
    });
  }
  // A caixa de digitar é a parte editável que está com o foco dentro da conversa.
  function campoFocado() {
    const a = document.activeElement;
    if (!a || !a.isContentEditable) return null;
    // Qualquer caixa editável fora da coluna da esquerda (lá fica a busca).
    if (a.closest('#side, #pane-side')) return null;
    return a.closest('[contenteditable="true"]') || a;
  }
  function textoDigitado(campo) {
    return ((campo && (campo.innerText || campo.textContent)) || '').replace(/\u00a0/g, ' ').trim();
  }
  function achar(t) {
    if (!/^\/\S{0,30}$/.test(t)) return [];
    const b = t.toLowerCase();
    return (cfg.listaRespostas || []).filter((r) => r.atalho && r.texto && r.atalho.toLowerCase().startsWith(b));
  }
  function atualizarSug() {
    if (!cfg.respostas) { fecharSug(); return; }
    const campo = campoFocado();
    if (!campo) { fecharSug(); return; }
    const lista = achar(textoDigitado(campo));
    if (!lista.length) { fecharSug(); return; }
    if (!caixaSug) sugAtiva = 0;
    mostrarSug(lista);
  }
  // Mostra as sugestões quando solta a tecla (funciona mesmo se o WhatsApp esconder o "input").
  window.addEventListener('keyup', (e) => {
    if (['ArrowDown', 'ArrowUp', 'Tab', 'Enter', 'Escape'].includes(e.key)) return;
    setTimeout(atualizarSug, 0);
  }, true);
  window.addEventListener('input', () => setTimeout(atualizarSug, 0), true);
  window.addEventListener('keydown', (e) => {
    if (!cfg.respostas) return;
    const campo = campoFocado();
    if (!campo) return;
    // Recalcula na hora, sem depender da caixinha já estar aberta.
    const lista = achar(textoDigitado(campo));
    if (!lista.length) { fecharSug(); return; }
    if (!caixaSug) { sugAtiva = 0; mostrarSug(lista); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); e.stopImmediatePropagation();
      sugAtiva = (sugAtiva + (e.key === 'ArrowDown' ? 1 : lista.length - 1)) % lista.length;
      mostrarSug(lista);
    } else if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
      e.preventDefault(); e.stopImmediatePropagation();
      inserir(lista[Math.min(sugAtiva, lista.length - 1)].texto);
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      fecharSug();
    }
  }, true);

  // ---------- 5) Esconder senhas e CPFs ----------
  const SENSIVEL = /senha|password|\bcpf\b|\d{3}\.\d{3}\.\d{3}-\d{2}/i;
  function esconder() {
    if (!cfg.esconder) {
      // Desligado: só tira o borrado que sobrou, sem olhar todos os textos.
      for (const el of document.querySelectorAll('.vxBorrado')) el.classList.remove('vxBorrado');
      return;
    }
    const alvos = document.querySelectorAll(
      '#pane-side span[dir="auto"], #pane-side span[dir="ltr"], #main span.selectable-text, #main .copyable-text span[dir]'
    );
    for (const el of alvos) {
      const marcar = cfg.esconder && !el.querySelector('span[dir], span.selectable-text') && SENSIVEL.test(el.textContent || '');
      if (marcar) {
        // Não borra o nome da conversa.
        if (el.closest('#pane-side') && el.hasAttribute('title')) continue;
        el.classList.add('vxBorrado');
      } else if (el.classList.contains('vxBorrado')) {
        el.classList.remove('vxBorrado');
      }
    }
  }

  // ---------- 6) Resumo do dia ----------
  // As conversas respondidas hoje ficam salvas neste navegador, então o F5 não zera.
  const CHAVE_DIA = 'vxRespondidasHoje';
  function hojeTexto() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  let dia = { data: hojeTexto(), ids: [], meus: [] };
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE_DIA) || 'null');
    if (s && s.data === dia.data && Array.isArray(s.ids)) dia = { data: s.data, ids: s.ids, meus: s.meus || [] };
  } catch (_) {}
  function ehMinha(m) {
    if (!cfg.nome) return false;
    const p = '*' + cfg.nome + ':*';
    const txt = String(m.body || m.caption || '');
    return txt.startsWith(p);
  }
  let tituloGuardado = null;
  function tituloWhatsApp(lado) {
    if (tituloGuardado && document.contains(tituloGuardado) && tituloGuardado.offsetWidth) return tituloGuardado;
    tituloGuardado = null;
    // Procurar em todos os elementos pesa: tenta no máximo a cada 5 segundos.
    if (Date.now() - (tituloWhatsApp.ultima || 0) < 5000) return null;
    tituloWhatsApp.ultima = Date.now();
    const ladoR = lado.getBoundingClientRect();
    for (const el of document.querySelectorAll('h1, h2, header span, header div, span, div')) {
      if (el.children.length || (el.textContent || '').trim() !== 'WhatsApp') continue;
      const er = el.getBoundingClientRect();
      // Tem que estar na coluna da esquerda, acima da lista.
      if (er.width && er.left >= ladoR.left - 5 && er.right <= ladoR.right + 5 && er.top < ladoR.top + 120) {
        tituloGuardado = el;
        break;
      }
    }
    return tituloGuardado;
  }
  function resumo(conversas) {
    const lado = document.getElementById('side');
    let r = document.querySelector('.vxResumo');
    if (!cfg.resumo || !lado) { if (r) r.remove(); return; }
    if (dia.data !== hojeTexto()) dia = { data: hojeTexto(), ids: [], meus: [] }; // virou o dia
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const desde = hoje.getTime() / 1000;
    const ids = new Set(dia.ids);
    const meus = new Set(dia.meus);
    const antes = ids.size + meus.size;
    let esperando = 0;
    for (const c of conversas) {
      const id = idDe(c);
      if (!id || ehConversaVoce(c)) continue;
      for (const m of mensagens(c)) {
        if (!m || !m.id || !m.id.fromMe || Number(m.t) < desde) continue;
        ids.add(id);
        if (ehMinha(m)) meus.add(id);
      }
      if (minutosEsperando(c) !== null) {
        const u = ultimaMsg(c);
        if (u && Number(u.t) >= desde) esperando++;
      }
    }
    if (ids.size + meus.size !== antes) {
      dia.ids = Array.from(ids);
      dia.meus = Array.from(meus);
      try { localStorage.setItem(CHAVE_DIA, JSON.stringify(dia)); } catch (_) {}
    }
    if (!r) {
      r = document.createElement('div');
      r.className = 'vxResumo';
      document.body.appendChild(r);
    }
    // Fica do lado do título "WhatsApp", em cima da lista.
    const titulo = tituloWhatsApp(lado);
    if (titulo) {
      const tr = titulo.getBoundingClientRect();
      r.style.left = (tr.right + 12) + 'px';
      r.style.top = (tr.top + tr.height / 2 - 11) + 'px';
    } else {
      const caixa = lado.getBoundingClientRect();
      r.style.left = (caixa.left + 12) + 'px';
      r.style.top = (caixa.bottom - 92) + 'px';
    }
    const voce = cfg.assinatura && cfg.nome ? ' · você ' + meus.size : '';
    const t = 'Hoje ✔ ' + ids.size + voce + ' · ⏳ ' + esperando;
    if (r.textContent !== t) r.textContent = t;
    r.title = '✔ Respondidas hoje: conversas em que a conta mandou mensagem (você ou colegas).\n' +
      'Você: conversas com mensagem sua (pela assinatura).\n' +
      '⏳ Esperando: a última mensagem é do cliente, chegou hoje e não foi encerrada.';
  }

  // ---------- 7) Mensagens apagadas ----------
  // Guarda o texto das mensagens do cliente quando chegam (só neste Chrome).
  // Se o cliente apagar depois, mostra o texto guardado embaixo de "Mensagem apagada".
  const CHAVE_APG = 'vxTextos';
  const MAX_TEXTOS = 3000;
  let textos = {}; // id da mensagem -> { b, t }
  try { textos = JSON.parse(localStorage.getItem(CHAVE_APG) || '{}') || {}; } catch (_) {}
  let textosMudou = false;
  function idMsg(m) {
    try { return m.id._serialized || (m.id.toString && m.id.toString()) || String(m.id); } catch (_) { return null; }
  }
  function guardarTexto(m) {
    try {
      if (!cfg.apagadas || !m || !m.id || m.id.fromMe) return;
      const tipo = String(m.type || '');
      if (tipo === 'revoked' || /notification|e2e|gp2/.test(tipo)) return;
      const id = idMsg(m);
      if (!id || textos[id]) return;
      const corpo = tipo === 'chat' ? String(m.body || '') : String(m.caption || '');
      if (tipo === 'chat' && !corpo) return;
      const nomes = { image: 'foto', video: 'vídeo', ptt: 'áudio', audio: 'áudio', document: 'arquivo', sticker: 'figurinha' };
      const rotulo = tipo === 'chat' ? corpo : '[' + (nomes[tipo] || tipo) + ']' + (corpo ? ' ' + corpo : '');
      textos[id] = { b: rotulo.slice(0, 2000), t: Number(m.t) || 0 };
      textosMudou = true;
    } catch (_) {}
  }
  let apagadasLigado = false;
  let ganchoOk = false;
  const revogadas = {}; // id da mensagem original -> true
  function chaveId(k) {
    try { return k._serialized || String(k); } catch (_) { return null; }
  }
  function ligarApagadas() {
    if (apagadasLigado) return;
    const m = mod('WAWebMsgCollection');
    const col = m && (m.MsgCollection || m.default);
    if (!col) return;
    // Toda mensagem nova passa por aqui antes de aparecer na tela, até a de "apagar".
    if (typeof col.processMultipleMessages === 'function' && !col.processMultipleMessages.__vx) {
      const orig = col.processMultipleMessages;
      const nova = function (chatId, msgs, ...resto) {
        try {
          for (const msg of msgs || []) {
            if (!msg) continue;
            if (msg.type === 'protocol' && /revoke/.test(String(msg.subtype || ''))) {
              const ref = chaveId(msg.protocolMessageKey);
              if (ref) {
                revogadas[ref] = true;
                console.log(TAG, 'mensagem apagada:', ref, textos[ref] ? 'texto guardado' : 'sem texto guardado');
              }
            } else {
              guardarTexto(msg);
            }
          }
        } catch (_) {}
        return orig.call(this, chatId, msgs, ...resto);
      };
      nova.__vx = true;
      col.processMultipleMessages = nova;
      ganchoOk = col.processMultipleMessages === nova;
    }
    if (typeof col.on === 'function') {
      col.on('add', guardarTexto);
      // A mensagem às vezes chega vazia e o texto entra depois.
      col.on('change:body', guardarTexto);
    }
    for (const msg of listaDe(col)) guardarTexto(msg);
    apagadasLigado = true;
    console.log(TAG, 'guardando textos para mensagens apagadas. gancho:', ganchoOk);
  }
  // Plano B: olha as últimas mensagens das conversas que mexeram na última hora.
  function varrerRecentes() {
    const limite = Date.now() / 1000 - 3600;
    for (const c of todasConversas()) {
      if ((Number(c.t) || 0) < limite) continue;
      const l = mensagens(c);
      for (let i = Math.max(0, l.length - 30); i < l.length; i++) guardarTexto(l[i]);
    }
  }
  window.vistoExtApagadas = () => ({
    ligada: !!cfg.apagadas, escutando: apagadasLigado, gancho: ganchoOk,
    guardadas: Object.keys(textos).length, apagadasVistas: Object.keys(revogadas).length,
    ultimas: Object.keys(textos).slice(-3),
  });
  function salvarTextos() {
    if (!textosMudou) return;
    textosMudou = false;
    const ids = Object.keys(textos);
    if (ids.length > MAX_TEXTOS) {
      ids.sort((a, b) => textos[a].t - textos[b].t);
      for (const k of ids.slice(0, ids.length - MAX_TEXTOS)) delete textos[k];
    }
    try { localStorage.setItem(CHAVE_APG, JSON.stringify(textos)); } catch (_) {}
  }
  function mostrarApagadas() {
    ligarApagadas();
    const chat = chatAberto();
    const main = document.getElementById('main');
    if (!chat || !main) return;
    for (const m of mensagens(chat)) {
      if (!m || String(m.type) !== 'revoked') continue;
      const id = idMsg(m);
      const guardado = id && textos[id];
      if (!guardado) continue;
      let el = null;
      try { el = main.querySelector('[data-id="' + CSS.escape(id) + '"]'); } catch (_) {}
      // Plano B: acha pelo final do id (o WhatsApp às vezes muda o começo).
      if (!el) {
        const fim = String((m.id && m.id.id) || '');
        if (fim) try { el = main.querySelector('[data-id$="' + CSS.escape(fim) + '"]'); } catch (_) {}
      }
      if (!el || el.querySelector('.vxApagada')) continue;
      const caixa = el.querySelector('.copyable-text, [class*="message-in"]') || el;
      const d = document.createElement('div');
      d.className = 'vxApagada';
      d.textContent = '🗑 Apagada: ' + guardado.b;
      caixa.appendChild(d);
    }
  }
  setInterval(() => { if (cfg.apagadas) salvarTextos(); }, 10000);

  // ---------- Laço principal ----------
  // Para ficar leve: pausa enquanto você digita/envia, e as partes pesadas rodam devagar.
  function ocupado() { return Date.now() < (window.__vxOcupadoAte || 0); }
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.isContentEditable) window.__vxOcupadoAte = Date.now() + 1500;
  }, true);
  let assinaturaOk = false;
  let tentativas = 0;
  let volta = 0;
  setInterval(() => {
    try {
      if (!assinaturaOk && tentativas < 120) { tentativas++; assinaturaOk = instalarAssinatura(); }
      if (document.hidden || ocupado()) return;
      volta++;
      const conversas = todasConversas();
      const porTitulo = new Map();
      if (cfg.espera || cfg.assumir || cfg.retorno || cfg.analisar || cfg.notas) for (const c of conversas) { const t = tituloDe(c); if (t) porTitulo.set(t, c); }
      if (cfg.notas && volta % 10 === 1) lerNotas();
      pintarLista(porTitulo);
      botoesTopo();
      faixaNota();
      if (volta % 2 === 0) esconder();
      if (volta % 15 === 1) resumo(conversas);
      if (volta % 30 === 1) migrar(conversas);
      if (cfg.apagadas) { if (volta % 2 === 0) varrerRecentes(); mostrarApagadas(); }
    } catch (err) {
      console.warn(TAG, err);
    }
  }, 1000);

  console.log(TAG, 'carregado');
})();
