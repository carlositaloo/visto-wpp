// Configuração padrão. Só o "visto" vem ligado; o resto cada pessoa liga se quiser.
// eslint-disable-next-line no-unused-vars
var VISTO_PADRAO = {
  visto: true,
  assinatura: false,
  nome: '',
  assumir: false,
  retorno: true,
  analisar: true,
  notas: true,
  apagadas: false,
  espera: false,
  esperaAmarelo: 15,
  esperaVermelho: 60,
  respostas: false,
  listaRespostas: [
    { atalho: '/sair', texto: 'Saia do sistema, entre novamente e veja se deu certo.' },
    { atalho: '/usuario', texto: 'Qual o seu usuário?' },
  ],
  esconder: false,
  resumo: false,
};

// eslint-disable-next-line no-unused-vars
function vistoJuntar(salvo) {
  const c = Object.assign({}, VISTO_PADRAO, salvo || {});
  if (!Array.isArray(c.listaRespostas)) c.listaRespostas = VISTO_PADRAO.listaRespostas.slice();
  return c;
}
