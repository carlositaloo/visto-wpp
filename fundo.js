// Fica de olho na pasta da extensão.
// Quando o atualizador do Windows baixa uma versão nova, a extensão se recarrega sozinha.
const MINUTOS = 2;

async function conferirVersao() {
  try {
    const r = await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' });
    const noDisco = (await r.json()).version;
    const rodando = chrome.runtime.getManifest().version;
    if (noDisco && noDisco !== rodando) {
      console.log('Versão nova na pasta:', noDisco, '(rodando', rodando + '). Recarregando.');
      chrome.runtime.reload();
    }
  } catch (err) {
    console.warn('Não consegui conferir a versão', err);
  }
}

chrome.alarms.create('conferirVersao', { periodInMinutes: MINUTOS });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'conferirVersao') conferirVersao(); });
chrome.runtime.onStartup.addListener(conferirVersao);

// Depois de atualizar, recarrega as abas do WhatsApp Web para usar a versão nova.
// O WhatsApp guarda o rascunho que estava sendo digitado.
chrome.runtime.onInstalled.addListener(async (info) => {
  if (info.reason !== 'update') return;
  try {
    const abas = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
    for (const aba of abas) chrome.tabs.reload(aba.id);
  } catch (_) {}
});
