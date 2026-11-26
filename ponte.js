// Ponte: leva as configurações da extensão para os scripts que rodam dentro do WhatsApp.
/* global vistoJuntar */
(function () {
  function enviar(config) {
    window.postMessage({ origem: 'visto-ext', config: config, ligado: config.visto !== false }, '*');
  }

  // Depois de recarregar a extensão, a aba velha perde a ligação com ela.
  // Isso não é erro de verdade, então só ignoramos.
  function lerEstado() {
    try {
      if (!chrome.runtime || !chrome.runtime.id) return;
      chrome.storage.local.get({ config: null, ligado: true }, (d) => {
        const c = vistoJuntar(d.config);
        if (!d.config) c.visto = d.ligado !== false; // veio da versão antiga
        enviar(c);
      });
    } catch (_) {}
  }

  lerEstado();

  try {
    chrome.storage.onChanged.addListener((mud) => {
      if (mud.config || mud.ligado) lerEstado();
    });
  } catch (_) {}

  // Os scripts da página pedem as configurações quando terminam de carregar.
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.origem === 'visto-pagina' && e.data.pedir) {
      lerEstado();
    }
  });
})();
