# Checklist do novo painel de campanhas

Revisão do fluxo solicitado em 30/11: [calendário e criação de campanhas](REVISAO-VISUAL-CALENDARIO-CRIACAO-CAMPANHAS-2026-11-30.md). O calendário deve oferecer períodos prontos (Natal 2026, Ano Novo 2027 e demais modelos) antes da inclusão de produtos, além da criação personalizada.

## Implementado no checkout local

- [x] Editar período e escolher qualquer um dos 21 temas, sem restrição de mês.
- [x] Preparar rascunho Natal 2026 sem ofertas fictícias.
- [x] Oferecer Natal 2026 e Ano Novo 2027 como períodos prontos no calendário; ambos iniciam com produtos e preços vazios, podem ser editados e não são publicados ao selecionar.
- [x] Navegar entre dados, produtos e prévia/publicação; corrigir CSS que ocultava os dados.
- [x] Duplicar rascunho e paginar a lista de campanhas.
- [x] Converter o editor em wizard de quatro etapas: Período, Tema visual, Produtos e Conferência, com validação do período antes de avançar.
- [x] Configurar prioridade de 0 a 100; aceitar campanhas simultâneas com produtos distintos e impedir produto repetido em períodos sobrepostos no banco.
- [x] Preservar a proporção da moldura de Natal no mobile e no Story.
- [x] Inventariar os dez originais em `imagens-tema-sazional/` e documentar dimensões e usos em `INVENTARIO-ARTES-SAZONAIS-2026-11-30.md`.
- [x] Adicionar o elemento original de Ano Novo ao PNG do Story 9:16 com encaixe proporcional, sem alterar a imagem do produto.
- [x] Validar migrations em PostgreSQL em memória, 36 testes direcionados e build do painel.
- [x] Reexecutar a suíte completa do painel (113 testes em 19 arquivos), nove testes do assistente, teste de migrations e builds do painel e do site nesta continuação.

## Ainda necessário antes de concluir o plano

- [x] Aplicar no ambiente hospedado a migration de prioridades e a regra pública de retirada por vencimento. Homologação com oferta comercial real ainda depende de produtos aprovados.
- [x] Implementar sincronização de rascunhos com revisão otimista e histórico no servidor, mantendo a cópia local quando a rede falhar.
- [x] Aplicar `20261130193000_product_campaign_drafts.sql` e a função `product-showcase` no servidor hospedado. A função ativa é a versão 10; a lista remota de migrations contém `product_campaign_priorities`, `product_campaign_drafts` e `hide_campaigns_without_valid_items`.
- [ ] Comprovar recuperação de rascunhos entre computadores, conflitos reais e exclusão remota pelo painel autenticado.
- [x] Permitir apagar rascunho na lista, com confirmação, exclusão remota por revisão e pendência local recuperável se o envio falhar.
- [x] Adicionar autorização explícita de inspeção visual no app, limitada à sessão assistida e revogada ao bloquear ou sair.
- [x] Adicionar navegação restrita do modo assistido entre Campanhas, Calendário, campanha visível e seções do editor, com rolagem interna controlada; testes locais passaram.
- [x] Validar navegação v5 na janela Electron reiniciada e autorizada, entre Calendário, campanha e etapas Período, Tema e Produtos, sem publicação.
- [x] Corrigir o retorno assistido de Conferência para Produtos após falha observada na janela real; 8 testes do assistente passaram e o retorno foi confirmado na janela reiniciada.
- [x] Capturar e revisar o wizard a 1264 × 681; a rolagem ficou dentro do conteúdo, com ações visíveis no rodapé.
- [x] Inspecionar a etapa Tema visual atualizada depois de reiniciar o app: resumo compacto do tema e botão Escolher tema visíveis a 1264 × 681.
- [x] Abrir e inspecionar visualmente o modal de temas na janela Electron autorizada.
- [x] Acrescentar ao modo assistido os comandos de abrir/fechar o modal sem selecionar tema e de capturar viewports temporários; nove testes de comandos passaram.
- [x] Validar abertura/fechamento do modal e captura temporária na janela assistida, sem alterar campanhas.
- [x] Capturar o modal em 1440 × 900, 1280 × 720, 768 × 1024 e 390 × 844; rever as quatro imagens locais. Capturar também o wizard em tablet e mobile.
- [x] Implementar biblioteca local compartilhada, editor reutilizável, substituição de imagem por campanha e remoção de fundo com revisão manual e aprovação explícita.
- [x] Implementar temas criados/editados/duplicados/importados/exportados localmente com áreas protegidas e artes editáveis.
- [x] Abrir e inspecionar o editor universal na janela Electron autorizada em 1280 × 720 e 390 × 844. A lista de imagens mostrou nomes cortados; foi feito ajuste CSS, pendente de nova captura após reiniciar o build. Temas customizados ainda exigem teste com arte aprovada.
- [ ] Sincronizar a biblioteca de imagens e de temas como registros independentes entre computadores; nesta versão são locais e o perfil aplicado acompanha o rascunho remoto.
- [ ] Eliminar a rolagem extensa do conteúdo principal nas demais seções; o wizard mantém rolagem interna acessível e o catálogo de temas usa modal.
- [x] Remover os títulos e subtítulos visuais de Campanhas, Calendário e Produtos, mantendo títulos acessíveis; retirar a chamada de criação da lista de Campanhas e concentrar Natal/Ano Novo nos períodos prontos do Calendário.
- [x] Confinar a rolagem às listas de campanhas, calendário e catálogo; manter a paginação das campanhas e produtos fora da lista rolável. Implementação e 24 testes direcionados passaram, mas a conferência visual no Electron reiniciado ainda está pendente.
- [x] Confirmar que os quatro botões do cabeçalho cabem na captura mobile de 390 × 844.
- [x] Confirmar em captura mobile 390 × 844 que o status da campanha quebra sem corte. Playwright não está instalado no checkout; executar fluxo E2E após disponibilizar o runner.
- [ ] Conferir Story exportado, compartilhamento e PDF com produtos e preços aprovados.
- [ ] Validar publicação agendada, prioridades e retorno ao padrão com o backend real e ofertas aprovadas.
- [x] Retirar somente o produto que ultrapassou o vencimento; manter os demais produtos da campanha. Quando todos vencem, a campanha deixa de aparecer na resposta pública. Teste PostgreSQL em memória passou.

Nenhuma campanha comercial real foi publicada neste trabalho.

## Continuação de 01/12 — servidor e vencimento

Foram aplicadas no projeto Supabase `jcyffbjsvwkmzgvilxha` três migrations: prioridades (`20261201062618`), rascunhos (`20261201062633`) e ocultação de campanhas sem itens válidos (`hide_campaigns_without_valid_items`). A função `product-showcase` foi publicada na versão 10. A consulta à função SQL pública respondeu com zero campanhas visíveis e duas publicadas fora do período; nenhum preço ou produto real foi alterado. O procedimento de exclusão de rascunho tem histórico e controle de revisão. O teste local do banco comprovou a retirada isolada de um item vencido, preservando outro, e a ocultação quando todos venceram.

A prévia local reutiliza o componente e os estilos da vitrine; a opção Celular agora abre a composição mobile com Stories dentro do iframe. Isso ainda não constitui prova de fidelidade visual integral do site em dispositivo físico. O cliente do modo assistido retornou `ENOENT` para o arquivo de sessão, então a inspeção do editor e do último ajuste mobile depende de nova sessão autorizada pelo operador. A biblioteca de imagens e temas permanece local como coleções independentes; o servidor recebe apenas cópias aplicadas ao rascunho. Essas pendências impedem marcar o checklist inteiro como concluído.

A chamada HTTP direta à função hospedada não pôde ser feita neste ambiente porque a resolução DNS do host Supabase falhou. A função SQL foi consultada no banco hospedado, retornou zero campanhas visíveis e há duas campanhas publicadas fora do período. Portanto, a atualização do servidor foi verificada estruturalmente, mas o fluxo público HTTP e a recuperação autenticada entre computadores continuam sem homologação.

Validação de código desta continuação: 121 testes do painel passaram antes do caso adicional de exclusão; os 24 testes direcionados do editor passaram depois dele. O teste de migrations PostgreSQL em memória passou. Após corrigir a prévia mobile, a suíte completa do site passou em execução serial: 107 testes em 21 arquivos. Os builds do painel e do site passaram. A revisão visual no Electron continua pendente.

A tentativa de gerar o instalador NSIS por `npm run dist:win` falhou porque `github.com` não resolveu no DNS ao baixar uma dependência do empacotador. Os executáveis em `painel-local/release/` ainda são de outubro e não contêm esta atualização. O build Vite do painel foi gerado, mas não equivale a um instalador pronto para atualização.

Próximo passo de homologação com o operador: abrir a versão atual pelo checkout (`cd painel-local; npm start`), autorizar o modo assistido e a inspeção visual em Configurações, e autorizar envios com o autenticador para testar sincronização entre computadores. Regerar o instalador quando o DNS de `github.com` estiver funcional. As permissões visuais e de envio são separadas, conforme `MODO-ASSISTIDO-OPERACAO.md`.

Após a autorização visual do operador, `assistantVersion: 5` respondeu e capturas reais do editor em PC e mobile foram abertas e revistas. A captura mobile do período confirmou o status legível, mas o editor de imagens mostrou miniaturas comprimidas e nomes cortados. O CSS da biblioteca foi corrigido; uma nova captura do build reiniciado ainda é necessária. A janela mostrou **Autorizar envios**, então o envio remoto ainda não estava autorizado nessa captura. Foi acrescentada a ação **Sincronizar todos os pendentes** na lista para forçar a conciliação após essa autorização.

## Homologação local sem autorizar envios — decisão do operador em 01/12

O operador optou por manter **Autorizar envios** bloqueado até revisar o escopo. Nenhum rascunho, produto, tema ou imagem foi enviado durante esta inspeção. A sessão assistida e a inspeção visual são permissões separadas e permaneceram ativas. Os comandos de navegação preservaram os rascunhos. Na janela em execução, a lista mostrou dois rascunhos locais visíveis: **Esquenta Black Friday** e **Nova campanha** (01/12 a 25/12/2026). O catálogo local mostrou 30 produtos; a consulta hospedada, somente leitura, mostrou 30 produtos e zero rascunhos remotos. Contagens iguais não provam revisões iguais nem ausência de alterações locais pendentes.

Testes locais da versão de código: 122 testes do painel em 23 arquivos, 10 testes do assistente, migrations PostgreSQL em memória, `node --check` e build Vite passaram. A suíte completa do site havia passado com 107 testes. `git diff --check` não encontrou erro. A captura 390 × 844 confirmou que o status da campanha é legível. A captura do editor 1280 × 720 e 390 × 844 identificou nomes cortados na biblioteca; o CSS foi corrigido e o build passou, mas a janela ainda usa o build anterior. A rolagem da área principal permanece (731 px na lista a 1280 × 720), contrariando o critério de rolagem somente em modais.

### Escopo proposto antes de qualquer autorização de envios

1. Revisar os rascunhos locais e os produtos pendentes. No código atual, um salvamento após autorizar envios pode tentar sincronizar **todos** os rascunhos ainda não confirmados e produtos com revisão local pendente; a ação **Sincronizar todos os pendentes** também força essa tentativa. Não assumir que ela envia apenas a campanha aberta.
2. Após aprovação explícita desse conjunto, autorizar envios no cabeçalho com o autenticador. Conferir o estado do botão antes de qualquer clique em salvar ou sincronizar.
3. Sincronizar rascunhos sem produtos fictícios nem publicação comercial; verificar no banco hospedado IDs, revisões e histórico. Reabrir o painel em outro computador e conferir a recuperação. Testar conflito editando duas cópias e verificar que nenhuma edição é sobrescrita silenciosamente.
4. Testar **Apagar rascunho** somente em um rascunho identificado para descarte e confirmar que sumiu da lista remota, com revisão histórica preservada. Não usar campanha publicada para este teste.
5. Inspecionar o CSS corrigido após reiniciar o painel e renovar as permissões visuais; validar Story, PDF, agendamento, prioridade e retorno ao tema normal com produtos e preços aprovados. Regerar o instalador quando `github.com` estiver acessível.

Até concluir os passos acima, manter pendentes os itens de recuperação real, biblioteca compartilhada independente, layout sem rolagem da área principal, prévia de todo o site com fidelidade comprovada e artes exportadas aprovadas. O site público não foi implantado nesta continuação.

Em 01/12, após as capturas apontarem o excesso de títulos e rolagem, a lista de campanhas perdeu a chamada de Natal e o rodapé de recomendação. O Calendário passou a abrir os períodos prontos em uma janela própria. As três páginas receberam contêineres de lista com rolagem interna, sem rolagem da página principal. Os 24 testes de `OfferCampaignPanel.test.jsx` e o build Vite do painel passaram. Falta conferir no Electron reiniciado as dimensões 1280 × 720 e 390 × 844; por isso o item geral de rolagem acima continua pendente.

Após o operador reiniciar e autorizar a inspeção visual, o cliente assistido versão 5 capturou Campanhas, Calendário e Produtos em 1280 × 720 e 390 × 844. A rolagem ficou nas listas e os títulos removidos não apareceram. A captura mobile da lista revelou sobreposição entre cartões: o contêiner em grade não acompanhava a altura do conteúdo. Foi trocado por coluna flexível, e a legenda do Calendário foi compactada para caber na área visível do desktop. O build Vite e os 24 testes direcionados passaram depois da correção; a janela Electron já aberta ainda exibe o build anterior, então a correção dos cartões e da legenda exige nova captura após reiniciar. O cabeçalho continuou mostrando **Autorizar envios**; nenhum envio foi feito nesta revisão.

Na segunda reinicialização autorizada em 01/12, as capturas reais confirmaram os dois ajustes: em 390 × 1600 os cartões de Campanhas ficaram separados, com conteúdo e ações dentro de cada borda; em 1280 × 720 a legenda inteira coube no Calendário. A captura de 390 × 844 confirmou o contêiner rolável da lista. O item geral de rolagem permanece aberto para as outras telas do painel, fora destas três páginas. O botão **Autorizar envios** permaneceu disponível, sem autorização de envio nem sincronização nesta validação.

Validação adicional em 01/12: 118 testes do painel, 107 do site, dois testes adicionais de gestão de temas, nove testes do assistente, testes de migrations e builds do painel e do site passaram. O painel reiniciado respondeu com `assistantVersion: 5`. Depois de reativar a permissão visual, a captura do wizard mobile e do modal atualizado em PC/tablet/mobile passou; a primeira tentativa havia retornado `VISUAL_INSPECTION_NOT_AUTHORIZED`. O status de salvamento da campanha ficou cortado no mobile e recebeu ajuste CSS posterior, ainda sem nova captura. Naquela etapa, nenhuma migration ou função havia sido aplicada ao servidor; a continuação hospedada está registrada acima.
