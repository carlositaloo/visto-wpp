// Roda dentro do WhatsApp Web.
// Segura o "visto" e só libera quando você envia mensagem na conversa.
// Versão 1.1: segura em duas camadas (sendSeen e markChatRead).
(function () {
  const TAG = '[Visto só respondendo]';
  console.log(TAG, 'carregado');
  let ligado = true;
  const liberadoAte = new Map(); // id da conversa -> horário até quando o visto passa
  const JANELA_MS = 5000;

  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.origem === 'visto-ext') {
      ligado = e.data.config ? e.data.config.visto !== false : e.data.ligado !== false;
      console.log(TAG, ligado ? 'ligado' : 'desligado');
    }
  });

  function idDaConversa(chat) {
    try {
      const id = chat && chat.id;
      if (!id) return null;
      return id._serialized || String(id);
    } catch (_) {
      return null;
    }
  }

  // Alguns recebem { chat }, outros recebem (chat, ...)
  function conversaDosArgs(args) {
    const a = args[0];
    if (a && a.chat) return a.chat;
    return a;
  }

  function estaLiberado(chat) {
    const id = idDaConversa(chat);
    return !!id && (liberadoAte.get(id) || 0) > Date.now();
  }

  function pegarModulo(nome) {
    try {
      return window.require && window.require(nome);
    } catch (_) {
      return null;
    }
  }

  // Troca a função do módulo pela nossa. Confere se a troca pegou.
  function trocar(mod, nomeFn, criar) {
    const original = mod[nomeFn];
    if (typeof original !== 'function') return null;
    if (original.__vistoExt) return original.__vistoOriginal;
    const nova = criar(original);
    nova.__vistoExt = true;
    nova.__vistoOriginal = original;
    try { mod[nomeFn] = nova; } catch (_) {}
    if (mod[nomeFn] !== nova) {
      try {
        Object.defineProperty(mod, nomeFn, { value: nova, writable: true, configurable: true });
      } catch (err) {
        console.warn(TAG, 'não consegui trocar', nomeFn, err);
      }
    }
    if (mod[nomeFn] !== nova) {
      console.warn(TAG, 'troca de', nomeFn, 'NÃO pegou');
      return null;
    }
    console.log(TAG, 'segurando', nomeFn);
    return original;
  }

  // ---- Lista de conversas que você viu, mas o visto foi segurado ----
  // Só na memória: ao dar F5 volta tudo ao normal (verde).
  const segurados = new Map(); // id -> { titulo, chat }
  try { localStorage.removeItem('vistoExtSegurados'); } catch (_) {}

  function salvar() {}

  function tituloDaConversa(chat) {
    try {
      return chat.formattedTitle || chat.name || (chat.contact && (chat.contact.name || chat.contact.pushname)) || '';
    } catch (_) {
      return '';
    }
  }

  // Guarda quantas mensagens não lidas cada conversa tinha.
  // O WhatsApp zera esse número ao abrir, então olhamos antes
  // e depois devolvemos o número, para o contador não sumir.
  const naoLidasAntes = new Map(); // id -> { n, t }

  // ---- Quantas mensagens do cliente ainda não foram vistas ----
  // Não confia só no número do WhatsApp (ele zera ao abrir a conversa).
  // vistoAte = horário da última mensagem do cliente que já foi vista.
  const vistoAte = new Map(); // id -> segundos
  function msgsReais(chat) {
    try {
      const l = chat.msgs && (chat.msgs.getModelsArray ? chat.msgs.getModelsArray() : chat.msgs.models);
      return (l || []).filter((m) => m && m.id && !/notification|gp2|e2e|revoked/.test(String(m.type || '')));
    } catch (_) { return []; }
  }
  // Mensagens do cliente depois da última resposta da conta.
  function recebidasSemResposta(chat) {
    const l = msgsReais(chat);
    const fora = [];
    for (let i = l.length - 1; i >= 0; i--) {
      if (l[i].id.fromMe) break;
      fora.unshift(l[i]);
    }
    return fora;
  }
  function iniciarVisto(chat, id) {
    if (vistoAte.has(id)) return;
    const todas = msgsReais(chat);
    if (!todas.length) return; // mensagens ainda não carregaram: espera
    const fora = recebidasSemResposta(chat);
    const n = Number(chat.unreadCount) || 0;
    if (!fora.length) { vistoAte.set(id, Number(todas[todas.length - 1].t) || 0); return; }
    // As últimas n mensagens do cliente são as não lidas.
    const vistas = fora.length - Math.min(n, fora.length);
    vistoAte.set(id, vistas > 0 ? Number(fora[vistas - 1].t) || 0 : Number(fora[0].t) - 1);
  }
  // Só conta mensagens que chegaram com o WhatsApp aberto, depois da extensão ligar.
  // Assim nunca inventa número em conversa antiga.
  const INICIO = Math.floor(Date.now() / 1000);
  function pendentes(chat) {
    const id = idDaConversa(chat);
    if (!id) return 0;
    iniciarVisto(chat, id);
    if (!vistoAte.has(id)) return 0;
    const ate = Math.max(vistoAte.get(id) || 0, INICIO);
    return recebidasSemResposta(chat).filter((m) => (Number(m.t) || 0) > ate).length;
  }
  function marcarVisto(chat) {
    const id = idDaConversa(chat);
    if (!id) return;
    vistoAte.set(id, Number((msgsReais(chat).slice(-1)[0] || {}).t) || Math.floor(Date.now() / 1000));
  }

  const respondidaDesde = new Map(); // id -> quando vimos a conversa respondida com número sobrando
  const ultimoN = new Map(); // id -> número de não lidas na última volta
  const nossoAte = new Map(); // id -> até quando a mudança do número foi feita por nós
  function lerNaoLidas() {
    try {
      const m = pegarModulo('WAWebChatCollection');
      const col = m && (m.ChatCollection || m.default);
      const lista = col && (col.getModelsArray ? col.getModelsArray() : col.models);
      if (!lista) return;
      const agora = Date.now();
      for (const c of lista) {
        const id = idDaConversa(c);
        if (!id) continue;
        iniciarVisto(c, id);
        const n = Number(c.unreadCount) || 0;
        const seg = segurados.get(id);
        if (seg) seg.chat = c;

        // Respondida (por você ou colega, de qualquer aparelho): tira de "Não lidas".
        if (jaRespondida(c)) {
          marcarVisto(c);
          if (seg) { liberar(c); continue; }
          // Sobrou número na bolinha? Depois de 2 s respondida, zera.
          if (n > 0) {
            const desde = respondidaDesde.get(id) || agora;
            respondidaDesde.set(id, desde);
            if (agora - desde > 600) { porNaoLidas(c, 0); respondidaDesde.delete(id); }
          } else respondidaDesde.delete(id);
          continue;
        }
        respondidaDesde.delete(id);

        // Um colega marcou como lida em outro PC? Então vale para todos.
        // Sinal 1: a conversa está na lista "Encerradas" (o botão Marcar como lida põe lá).
        // Sinal 2: o WhatsApp zerou o número sozinho, com a conversa fechada aqui.
        const antesN = ultimoN.get(id);
        ultimoN.set(id, n);
        let lidaFora = false;
        try { lidaFora = !!(window.vxEstaEncerrada && window.vxEstaEncerrada(c)); } catch (_) {}
        if (!lidaFora && antesN > 0 && n === 0 && !c.active && agora > (nossoAte.get(id) || 0)) lidaFora = true;
        if (lidaFora && (n > 0 || seg || pendentes(c) > 0)) {
          marcarVisto(c);
          if (seg) { chamadasSeguradas.delete(id); tirarSegurado(id); }
          if (n > 0) porNaoLidas(c, 0);
          continue;
        }

        const p = ligado ? pendentes(c) : 0;
        if (seg) {
          seg.qtd = Math.max(seg.qtd || 1, p, 1);
        }
        // O WhatsApp zerou ou não mostrou o número: devolve o número certo.
        const certo = seg ? seg.qtd : p;
        if (certo > 0 && n < certo && !estaLiberado(c)) {
          porNaoLidas(c, certo);
        }
        if (n > 0) naoLidasAntes.set(id, { n, t: agora });
        else {
          const v = naoLidasAntes.get(id);
          if (v && agora - v.t > 3000) naoLidasAntes.delete(id);
        }
      }
    } catch (_) {}
  }
  // Roda a cada 1 s (antes 0,3 s). Pausa enquanto você digita ou envia.
  setInterval(() => {
    if (document.hidden || Date.now() < (window.__vxOcupadoAte || 0)) return;
    lerNaoLidas();
  }, 1000);

  // Última mensagem de verdade da conversa (pula avisos do sistema).
  function ultimaMsgReal(chat) {
    try {
      const msgs = chat.msgs;
      if (!msgs) return null;
      const lista = msgs.getModelsArray ? msgs.getModelsArray() : (msgs.models || []);
      for (let i = lista.length - 1; i >= 0; i--) {
        const m = lista[i];
        if (m && m.id && !/notification|gp2|e2e|revoked/.test(String(m.type || ''))) return m;
      }
    } catch (_) {}
    return null;
  }

  // Muda o número de não lidas pelo jeito do WhatsApp (set), para a bolinha verde redesenhar.
  // Escrever direto "chat.unreadCount = x" escondia a bolinha das mensagens seguintes.
  function porNaoLidas(chat, v) {
    try { const i = idDaConversa(chat); if (i) nossoAte.set(i, Date.now() + 3000); } catch (_) {}
    try {
      if (typeof chat.set === 'function') {
        const muda = { unreadCount: v };
        if (v === 0 && chat.markedUnread) muda.markedUnread = false;
        chat.set(muda);
      } else {
        chat.unreadCount = v;
      }
    } catch (_) {}
  }

  // A última mensagem é da conta (sua ou de um colega, de qualquer aparelho)?
  // Então a conversa já foi respondida e não tem visto para segurar.
  // Se o WhatsApp diz que há não lidas, ou a conversa mexeu depois da última
  // mensagem carregada, chegou mensagem nova: não está respondida.
  function jaRespondida(chat) {
    const u = ultimaMsgReal(chat);
    if (!(u && u.id && u.id.fromMe)) return false;
    const tChat = Number(chat.t) || 0;
    if (tChat > (Number(u.t) || 0)) return false;
    return true;
  }

  // eslint-disable-next-line no-unused-vars
  function respondeuDepois(chat, desde) {
    return jaRespondida(chat);
  }

  function qtdAntes(id) {
    const v = naoLidasAntes.get(id);
    return v ? v.n : 0;
  }

  function tinhaNaoLida(chat, id) {
    const agora = Number(chat && chat.unreadCount) || 0;
    return agora > 0 || qtdAntes(id) > 0;
  }

  const avisados = new Set();
  function marcarSegurado(chat) {
    const id = idDaConversa(chat);
    if (!id) return;
    const antes = segurados.get(id);
    // Só marca se tem mensagem do cliente ainda não vista.
    const p = pendentes(chat);
    if (!antes && !p && !tinhaNaoLida(chat, id)) return;
    // Um colega já respondeu? Não segura nada.
    if (jaRespondida(chat)) return;
    const titulo = tituloDaConversa(chat);
    const qtd = Math.max(p, qtdAntes(id), Number(chat.unreadCount) || 0, 1);
    const desde = (antes && antes.desde) || Math.floor(Date.now() / 1000);
    segurados.set(id, { titulo: titulo || (antes && antes.titulo) || '', chat, qtd, desde });
    if (!avisados.has(id)) {
      avisados.add(id);
      console.log(TAG, 'visto segurado:', id, 'não lidas:', qtd);
    }
  }

  function tirarSegurado(id) {
    segurados.delete(id);
    naoLidasAntes.delete(id);
    avisados.delete(id);
  }

  // Guarda a última chamada que seguramos, para repetir igualzinho na hora de liberar.
  const chamadasSeguradas = new Map(); // id -> { sendSeen: args, markChatRead: args }
  const originais = {}; // nome -> função original do WhatsApp

  function segurador(nomeFn) {
    return (original) => {
      originais[nomeFn] = original;
      return function (...args) {
        const chat = conversaDosArgs(args);
        // Nada novo do cliente (ou já respondida): deixa o WhatsApp marcar como lida.
        const id0 = idDaConversa(chat);
        const nada = jaRespondida(chat) || (!segurados.has(id0) && !pendentes(chat) && !tinhaNaoLida(chat, id0));
        if (!ligado || estaLiberado(chat) || nada) {
          if (chat) marcarVisto(chat);
          return original.apply(this, args);
        }
        const id = idDaConversa(chat);
        if (id) {
          const c = chamadasSeguradas.get(id) || {};
          c[nomeFn] = args;
          chamadasSeguradas.set(id, c);
        }
        marcarSegurado(chat);
        return Promise.resolve();
      };
    };
  }

  let originalSendSeen = null;

  // Roda a função do WhatsApp e mostra erro se falhar (inclusive erro "atrasado").
  async function rodar(nome, args) {
    const fn = originais[nome];
    if (!fn) return false;
    try {
      await fn.apply(null, args);
      console.log(TAG, nome, 'enviado');
      return true;
    } catch (err) {
      console.warn(TAG, nome, 'falhou', err);
      return false;
    }
  }

  function ultimaRecebida(chat) {
    try {
      const lista = chat.msgs && (chat.msgs.getModelsArray ? chat.msgs.getModelsArray() : chat.msgs.models);
      if (!lista) return null;
      for (let i = lista.length - 1; i >= 0; i--) {
        const m = lista[i];
        if (m && m.id && !m.id.fromMe) return m;
      }
    } catch (_) {}
    return null;
  }

  function liberar(chat) {
    const id = idDaConversa(chat);
    if (!id) return;
    const info = segurados.get(id);
    liberadoAte.set(id, Date.now() + JANELA_MS);
    const guardadas = chamadasSeguradas.get(id) || {};
    chamadasSeguradas.delete(id);
    tirarSegurado(id);
    marcarVisto(chat);
    console.log(TAG, 'liberando visto:', id);

    setTimeout(async () => {
      // Devolve o número de não lidas, para o WhatsApp saber o que marcar.
      try {
        if (info && info.qtd && !(Number(chat.unreadCount) > 0)) porNaoLidas(chat, info.qtd);
      } catch (_) {}

      // 1) O recibo de leitura (tique azul) para a pessoa.
      let okRecibo = false;
      const msg = ultimaRecebida(chat);
      if (msg) okRecibo = await rodar('markChatRead', [chat, msg.id]);
      if (!okRecibo && guardadas.markChatRead) {
        okRecibo = await rodar('markChatRead', guardadas.markChatRead);
      }

      // 2) Marca como lida no WhatsApp (some o número, também no celular).
      let okVisto = false;
      if (guardadas.sendSeen) okVisto = await rodar('sendSeen', guardadas.sendSeen);
      if (!okVisto) okVisto = await rodar('sendSeen', [{ chat: chat, afterAvailable: false }]);
      if (!okVisto) okVisto = await rodar('sendSeen', [chat, false]);

      // Tira da aba "Não lidas" aqui também.
      if (okVisto) porNaoLidas(chat, 0);
      console.log(TAG, 'resultado:', { recibo: okRecibo, lida: okVisto });
    }, 300);
  }

  const passos = {
    sendSeen: () => {
      const mod = pegarModulo('WAWebUpdateUnreadChatAction');
      if (!mod) return false;
      const orig = trocar(mod, 'sendSeen', segurador('sendSeen'));
      if (orig) originalSendSeen = orig;
      return !!orig;
    },
    markChatRead: () => {
      const mod = pegarModulo('WAWebSendReadReceiptJob');
      if (!mod) return false;
      return !!trocar(mod, 'markChatRead', segurador('markChatRead'));
    },
    envio: () => {
      const mod = pegarModulo('WAWebSendMsgChatAction');
      if (!mod) return false;
      return !!trocar(mod, 'addAndSendMsgToChat', (original) => function (chat, ...resto) {
        // Primeiro manda a mensagem. O resto fica para depois, sem travar o envio.
        const r = original.call(this, chat, ...resto);
        setTimeout(() => {
          try {
            const id = idDaConversa(chat);
            if (id && segurados.has(id)) liberar(chat);
            marcarVisto(chat);
            if (Number(chat.unreadCount) > 0) porNaoLidas(chat, 0);
          } catch (_) {}
        }, 400);
        return r;
      });
    },
  };

  // O WhatsApp carrega os módulos aos poucos. Tenta de 1 em 1 segundo.
  const feito = {};
  let tentativas = 0;
  const timer = setInterval(() => {
    tentativas++;
    for (const nome of Object.keys(passos)) {
      if (!feito[nome]) feito[nome] = passos[nome]();
    }
    const tudo = Object.keys(passos).every((n) => feito[n]);
    if (tudo || tentativas >= 180) {
      clearInterval(timer);
      console.log(TAG, 'estado final:', JSON.stringify(feito), 'require existe:', typeof window.require);
      window.postMessage({ origem: 'visto-pagina', pedir: true }, '*');
    }
  }, 1000);

  // ---- Cor e botão na tela ----
  // Vermelho no mesmo tom suave do verde do WhatsApp, com texto escuro igual ao dele.
  const COR = '#f15c6d'; // você já viu, mas a pessoa não sabe
  const COR_TEXTO = '#111b21';

  function acharChat(id) {
    const v = segurados.get(id);
    if (v && v.chat) return v.chat;
    try {
      const m = pegarModulo('WAWebChatCollection');
      const col = m && (m.ChatCollection || m.default);
      return col && col.get ? col.get(id) : null;
    } catch (_) {
      return null;
    }
  }

  // Números de telefone vêm com letras invisíveis de direção do texto. Tira elas.
  function limpar(txt) {
    return (txt || '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  }

  function titulosSegurados() {
    const t = new Map();
    for (const [id, v] of segurados) if (v.titulo) t.set(limpar(v.titulo), id);
    return t;
  }

  // Acha as linhas de conversa da lista.
  function linhasDaLista(lado) {
    let linhas = Array.from(lado.querySelectorAll('[role="listitem"], [role="row"]'));
    // Fica só com a linha de fora, para não pintar duas vezes.
    linhas = linhas.filter((l) => !linhas.some((o) => o !== l && o.contains(l)));
    if (linhas.length) return linhas;
    // Plano B: cada linha tem uma foto e fica com ~70px de altura.
    const divs = Array.from(lado.querySelectorAll('div')).filter(
      (d) => d.offsetHeight >= 60 && d.offsetHeight <= 90 && d.querySelector('img, svg')
    );
    return divs.filter((l) => !divs.some((o) => o !== l && o.contains(l)));
  }

  function nomesDaLinha(linha) {
    const nomes = new Set();
    for (const s of linha.querySelectorAll('span[title], span[dir="auto"]')) {
      const t = limpar(s.getAttribute('title') || s.textContent);
      if (t) nomes.add(t);
    }
    return nomes;
  }

  let avisouDebug = false;
  // Todas as conversas por nome, para achar o número de não lidas de cada linha.
  let todosPorTitulo = new Map();
  function atualizarTodos() {
    const m = new Map();
    try {
      const mod = pegarModulo('WAWebChatCollection');
      const col = mod && (mod.ChatCollection || mod.default);
      const lista = col && (col.getModelsArray ? col.getModelsArray() : col.models);
      for (const c of lista || []) {
        const t = limpar(tituloDaConversa(c));
        if (t) m.set(t, c);
      }
    } catch (_) {}
    todosPorTitulo = m;
  }
  function pintarLista(titulos) {
    atualizarTodos();
    const lado = document.getElementById('pane-side');
    if (!lado) return;
    const linhas = linhasDaLista(lado);
    let pintadas = 0;
    for (const linha of linhas) {
      let segurado = false;
      let idLinha = null;
      for (const n of nomesDaLinha(linha)) if (titulos.has(n)) { segurado = true; idLinha = titulos.get(n); break; }
      const selo = Array.from(linha.querySelectorAll('[aria-label]'))
        .find((s) => /n[ãa]o lida|unread/i.test(s.getAttribute('aria-label')));
      let ponto = linha.querySelector('.vistoExtPonto');

      if (segurado) pintadas++;
      if (segurado && selo) {
        selo.style.setProperty('background-color', COR, 'important');
        selo.style.setProperty('color', COR_TEXTO, 'important');
        selo.dataset.vistoExt = '1';
        if (ponto) ponto.remove();
      } else if (segurado && !selo) {
        // O WhatsApp tirou a bolinha ao abrir. Põe uma igual à dele, mas vermelha.
        if (!ponto) {
          const info = segurados.get(idLinha);
          const fixada = !!linha.querySelector('[data-icon*="pin"]');
          ponto = document.createElement('span');
          ponto.className = 'vistoExtPonto';
          ponto.title = 'Você viu, mas o visto está segurado';
          ponto.textContent = String((info && info.qtd) || 1);
          ponto.style.cssText =
            'position:absolute;right:' + (fixada ? 42 : 16) + 'px;bottom:14px;' +
            'min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;' +
            'background:' + COR + ';color:' + COR_TEXTO + ';font-size:12px;font-weight:600;line-height:20px;' +
            'text-align:center;z-index:5;pointer-events:none;font-family:inherit';
          if (getComputedStyle(linha).position === 'static') linha.style.position = 'relative';
          linha.appendChild(ponto);
        }
      } else {
        if (selo && selo.dataset.vistoExt) {
          selo.style.removeProperty('background-color');
          selo.style.removeProperty('color');
          delete selo.dataset.vistoExt;
        }
        // Mensagem nova e o WhatsApp não desenhou a bolinha verde? Desenha uma igual.
        let qtdVerde = 0;
        if (!selo) {
          for (const n of nomesDaLinha(linha)) {
            const c = todosPorTitulo.get(n);
            if (c) { qtdVerde = jaRespondida(c) ? 0 : Math.max(Number(c.unreadCount) || 0, ligado ? pendentes(c) : 0); break; }
          }
        }
        if (qtdVerde > 0) {
          if (!ponto) {
            ponto = document.createElement('span');
            ponto.className = 'vistoExtPonto';
            if (getComputedStyle(linha).position === 'static') linha.style.position = 'relative';
            linha.appendChild(ponto);
          }
          const fixada = !!linha.querySelector('[data-icon*="pin"]');
          ponto.title = qtdVerde + ' mensagem(ns) não lida(s)';
          if (ponto.textContent !== String(qtdVerde)) ponto.textContent = String(qtdVerde);
          ponto.style.cssText =
            'position:absolute;right:' + (fixada ? 42 : 16) + 'px;bottom:14px;' +
            'min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;' +
            'background:#25d366;color:#111b21;font-size:12px;font-weight:600;line-height:20px;' +
            'text-align:center;z-index:5;pointer-events:none;font-family:inherit';
        } else if (ponto) ponto.remove();
      }
    }
    // A conversa pode estar fora da tela (rolagem ou filtro). Isso é normal, não avisa nada.
    if (titulos.size && !pintadas && !avisouDebug) {
      avisouDebug = true;
    }
  }

  // Para eu investigar: digite vistoExtDebug('parte do nome') no Console.
  window.vistoExtDebug = (busca) => {
    if (busca) {
      atualizarTodos();
      const b = String(busca).replace(/\D/g, '') || String(busca).toLowerCase();
      const out = [];
      for (const [t, c] of todosPorTitulo) {
        if (!t.replace(/\D/g, '').includes(b) && !t.toLowerCase().includes(b)) continue;
        const u = ultimaMsgReal(c);
        out.push({
          titulo: t, naoLidasWpp: c.unreadCount, marcadaNaoLida: c.markedUnread,
          pendentes: pendentes(c), segurado: segurados.has(idDaConversa(c)),
          respondida: jaRespondida(c), ultimaMinha: !!(u && u.id && u.id.fromMe),
          tConversa: c.t, tUltima: u && u.t,
          campoProprio: Object.prototype.hasOwnProperty.call(c, 'unreadCount'),
        });
      }
      return out;
    }
    const lado = document.getElementById('pane-side');
    const linhas = lado ? linhasDaLista(lado) : [];
    return {
      segurados: Array.from(segurados.values()).map((v) => v.titulo),
      linhas: linhas.length,
      primeiraLinha: linhas[0] ? Array.from(nomesDaLinha(linhas[0])) : null,
      roles: linhas[0] ? linhas[0].getAttribute('role') : null,
    };
  };

  let barra = null;
  function mostrarBarra(titulos) {
    const topo = document.querySelector('#main header span[title], #main header span[dir="auto"]');
    const titulo = topo && limpar(topo.getAttribute('title') || topo.textContent);
    const id = titulo && titulos.get(titulo);
    const main = document.getElementById('main');
    if (!id || !main) {
      if (barra) barra.remove();
      barra = null;
      return;
    }
    if (barra && barra.dataset.id === id && main.contains(barra)) return;
    if (barra) barra.remove();
    barra = document.createElement('div');
    barra.dataset.id = id;
    // Só um botão pequeno, embaixo à direita, em cima da caixa de digitar.
    barra.style.cssText =
      'position:absolute;right:16px;bottom:70px;z-index:999;font-family:inherit';
    const botao = document.createElement('button');
    botao.textContent = 'Marcar como lida';
    botao.title = 'Manda o visto sem você responder';
    botao.style.cssText =
      'background:#00a884;color:#111b21;border:0;border-radius:12px;padding:3px 10px;' +
      'cursor:pointer;font-weight:600;font-size:11.5px;font-family:inherit;' +
      'box-shadow:0 1px 3px rgba(11,20,26,.4);opacity:.9';
    botao.onmouseenter = () => { botao.style.background = '#06cf9c'; botao.style.opacity = '1'; };
    botao.onmouseleave = () => { botao.style.background = '#00a884'; botao.style.opacity = '.9'; };
    botao.onclick = () => {
      const chat = acharChat(id);
      if (chat) liberar(chat);
      else tirarSegurado(id);
      if (barra) barra.remove();
      barra = null;
    };
    barra.append(botao);
    main.style.position = main.style.position || 'relative';
    main.appendChild(barra);
  }

  setInterval(() => {
    if (document.hidden || Date.now() < (window.__vxOcupadoAte || 0)) return;
    try {
      const titulos = ligado ? titulosSegurados() : new Map();
      pintarLista(titulos);
      // O botão "Marcar como lida" agora fica no recursos.js (também encerra).
      if (barra) { barra.remove(); barra = null; }
    } catch (_) {}
  }, 1000);

  // Para o recursos.js usar.
  window.vistoExt = {
    segurado: (id) => segurados.has(id),
    liberar: (chat) => liberar(chat),
  };
})();
