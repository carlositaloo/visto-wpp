# Visto só respondendo (WhatsApp Web)

Extensão do Chrome para equipes que usam o mesmo WhatsApp Web.

- **Segurar o visto:** a conversa só fica lida quando alguém da conta responde ou clica em "Marcar como lida". Bolinha vermelha = você já viu.
- **Assinatura:** põe `*Seu nome:*` no começo das mensagens.
- **Assumir conversa:** põe a conversa na lista "Atendendo Seu nome".
- **Tempo de espera:** mostra há quanto tempo o cliente espera, com o botão Encerrar.
- **Respostas prontas:** digite `/atalho` e aperte Tab.
- **Esconder senhas e CPFs:** borra mensagens sensíveis.
- **Resumo do dia:** conversas respondidas e esperando.

Cada função liga e desliga em **Configurações** (clique no ícone da extensão).

## Instalar (uma vez só)

1. Baixe o [instalar.bat](https://raw.githubusercontent.com/carlositaloo/visto-wpp/main/instalar.bat) (botão direito > Salvar link como).
2. Dê dois cliques no `instalar.bat`. Se o Windows avisar, clique em **Mais informações > Executar assim mesmo**.
3. Na página `chrome://extensions` que abrir:
   1. Ligue o **Modo do desenvolvedor** (canto de cima, à direita).
   2. Clique em **Carregar sem compactação**.
   3. Escolha a pasta `C:\Users\SEU_USUARIO\VistoWpp` (o caminho já fica copiado, é só colar).
4. Abra o WhatsApp Web numa aba nova.

## Atualizações

O Windows confere o GitHub a cada 1 hora e ao ligar o PC. Quando tem versão nova, baixa sozinho, e a extensão se recarrega em até 2 minutos.

O registro fica em `VistoWpp\atualizar.log`.

## Desinstalar

1. Em `chrome://extensions`, clique em **Remover** na extensão.
2. Rode o `desinstalar.bat` da pasta `VistoWpp` para tirar a atualização automática.
3. Apague a pasta `VistoWpp`, se quiser.
