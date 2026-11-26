/* global vistoJuntar */
const caixa = document.getElementById('ligado');

chrome.storage.local.get({ config: null, ligado: true }, (d) => {
  const c = vistoJuntar(d.config);
  if (!d.config) c.visto = d.ligado !== false;
  caixa.checked = c.visto;
});

caixa.addEventListener('change', () => {
  chrome.storage.local.get({ config: null }, (d) => {
    const c = vistoJuntar(d.config);
    c.visto = caixa.checked;
    chrome.storage.local.set({ config: c });
  });
});

document.getElementById('config').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('versao').textContent = 'Versão ' + chrome.runtime.getManifest().version;
