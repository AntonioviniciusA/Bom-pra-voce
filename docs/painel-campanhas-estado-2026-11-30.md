# Painel de campanhas — estado em 30/11/2026

## Continuação do checklist (wizard e períodos prontos)

- O editor usa quatro etapas com validação de período. `painel-local/src/campaignPeriodTemplates.js` registra Natal 2026 e Ano Novo 2027; o calendário cria ou reabre esses rascunhos sem ofertas fictícias. O botão da lista agora abre o calendário. A escolha de tema continua independente da data.
- A janela Electron reiniciada confirmou a navegação de Conferência para Produtos sem alteração do rascunho. A etapa Tema visual mostra o tema em resumo compacto; o seletor abre em modal. A captura direta do modal e as capturas em outras resoluções ainda dependem do próximo reinício do app com o comando `capture-viewport`.
- O modo assistido passou a permitir abrir/fechar o modal sem selecionar tema e capturar temporariamente um viewport emulado sob a autorização visual existente. Os comandos restauram a configuração da janela depois de capturar. Não alteram campanhas.
- O elemento transparente `ano-novo/originais/story.webp` foi integrado ao renderizador do PNG de Story 1080 × 1920 por encaixe proporcional. Os dez originais de `imagens-tema-sazional/` foram inventariados em `INVENTARIO-ARTES-SAZONAIS-2026-11-30.md`; nenhum foi substituído. O Story final com uma oferta aprovada ainda não foi conferido visualmente.
- Verificações: 113 testes do painel, 9 testes do assistente, migrations em PostgreSQL em memória, build do painel e build do site passaram. O Supabase hospedado ainda mostra `product-showcase` v9 e não lista as duas migrations novas. Não houve deploy nem publicação comercial nesta continuação.

## Decisão implementada

O calendário agora oferece os 21 temas em qualquer mês; a indicação sazonal é apenas sugestão. O editor informa quando o fim do período precede o início. A criação continua como rascunho local, sem publicação.

Arquivos alterados: `painel-local/src/OfferCampaignPanel.jsx` e `painel-local/src/OfferCampaignPanel.test.jsx`. Nenhuma migration foi criada nesta etapa.

## Arquitetura encontrada

- `painel-local/src/services/productDrafts.js` mantém `campaigns` em IndexedDB. O catálogo de produtos tem sincronização remota separada. Portanto, rascunhos de campanha ainda não têm persistência de servidor, auditoria ou recuperação entre computadores.
- `bom-pra-voce-novo/src/Components/Tabloide/seasonalThemes.js` contém os 21 temas. Natal e Ano-Novo já têm imagens para celular, notebook e miniatura, com originais em `src/images/offer-themes/*/originais`.
- Os manifestos `docs/vitrine-sazonal-2026-10-24/assets-v1/{natal,ano-novo}/manifesto.json` marcam a aprovação editorial como pendente. Esses materiais não equivalem a campanhas comerciais aprovadas.
- `imagens-tema-sazional` contém dez arquivos: seis de Natal e quatro elementos de Black Friday. Os originais foram mantidos.

## Validação desta etapa

`npm test -- --run src/OfferCampaignPanel.test.jsx`: 15 testes passaram. `git diff --check`: sem erros.

## Trabalho ainda necessário

Homologação da persistência de rascunhos e das prioridades no servidor hospedado; biblioteca/editor de imagens e remoção de fundo; templates protegidos; importação/exportação de temas; navegação administrativa sem rolagem global; integração final de Natal 2026 e Ano-Novo 2027 em site, Story 9:16, compartilhamento e PDF; testes Playwright e inspeção visual em múltiplas resoluções. É necessário validar esses fluxos antes de declarar a implementação concluída. Nenhuma campanha real foi publicada.

## Natal 2026 — continuação

O painel ganhou a ação **Preparar Natal 2026**, que cria uma única campanha local `natal-2026`, com título “Natal à mesa”, tema `natal`, período inclusivo de 01/12 a 25/12/2026 e lista de ofertas vazia. A ação não publica. O arquivo original `moldura-natalina-original.png` foi inspecionado visualmente e preservado. O fundo do site mobile e do Story usa agora encaixe proporcional; o renderizador de imagem 1080 × 1920 aplica escala proporcional com corte central mínimo. Arquivos adicionais: `bom-pra-voce-novo/src/Components/ProductOffers/ProductOffers.css` e `story.js`. Não houve migration nem alteração de dados comerciais.

O teste dirigido do painel passou com 16 casos. Ainda falta conferência visual em navegador nas resoluções alvo e validação do material exportado com uma oferta aprovada; o rascunho vazio não é prova de publicação ou de consistência do PDF.

## Novo painel — continuação local

- O editor ganhou navegação entre **Período e tema**, **Produtos** e **Prévia e publicação**. A regra CSS que escondia os dados da campanha foi removida; a largura mínima de 1050 px em telas menores também foi removida. A lista de campanhas agora tem paginação de quatro itens e ação de duplicar como rascunho.
- A campanha permite prioridade de 0 a 100. O validador do servidor inclui a prioridade no snapshot publicado. A migration `supabase/migrations/20261130190000_product_campaign_priorities.sql` troca o bloqueio de qualquer sobreposição de períodos por conflito do mesmo produto e ordena campanhas vigentes pela prioridade. Ela ainda precisa ser aplicada e homologada no ambiente hospedado. Veja `docs/ADR-2026-11-30-campanhas-simultaneas.md`.
- Validação: 30 testes direcionados do painel e do contrato de publicação passaram; `npm run test:database` aplicou todas as migrations em PostgreSQL em memória e verificou campanhas simultâneas, prioridade, conflito e retirada. O build Vite do painel passou. Nenhuma publicação comercial ou deploy foi realizado.
- Permanecem pendentes: homologar a persistência de rascunhos no servidor hospedado; biblioteca/editor universal de imagens; remoção automática de fundo; temas personalizados com importação/exportação; templates protegidos; conferência visual e Playwright em resoluções reais; revisão de PDFs e artes compartilháveis; modais para todo conteúdo extenso. A área de conteúdo agora rola dentro do painel, mas a exigência mais estrita de permitir rolagem somente em modais ainda não está satisfeita.
- A tentativa de abrir a prévia local de Natal no navegador integrado retornou `ERR_CONNECTION_TIMED_OUT`. Não houve inspeção visual via navegador nesta etapa. O servidor de desenvolvimento também informou tempo esgotado ao iniciar a interface; não tratar o build como prova de funcionamento visual.

## Continuação: autorização visual e rascunhos no servidor

- **Configurações do app:** `painel-local/src/AdminPanel.jsx` e `AdminPanel.css` exibem a permissão de inspeção visual. `electron/assistant.cjs`, `main.cjs` e `preload.cjs` implementam captura somente pela janela Electron visível, com sessão assistida autenticada, autorização explícita e revogação ao sair, bloquear ou desconectar. `scripts/assistant-client.mjs` salva o PNG localmente sem imprimir a imagem em base64. O comando está descrito em `docs/MODO-ASSISTIDO-OPERACAO.md`.
- **Rascunhos:** a migration `supabase/migrations/20261130193000_product_campaign_drafts.sql` cria tabela privada e histórico com controle de revisão. `supabase/functions/product-showcase/index.ts` recebe as ações `draft_list` e `draft_save`, com campos permitidos. `painel-local/src/services/adminApi.js` e `productDrafts.js` sincronizam campanhas, conservam a cópia local e mostram pendência quando o servidor não confirma.
- **Validação:** migration executada pelo teste de banco em memória; 36 testes direcionados de administração, campanhas e serviço de rascunhos passaram; build Vite e `node --check` dos arquivos Electron passaram. A tentativa de iniciar o Electron para teste de fumaça terminou com código 1 sem diagnóstico útil. Não foi possível testar a permissão visual com a janela autenticada nem confirmar sincronização contra o servidor hospedado. O Supabase CLI não está instalado neste ambiente, então a migration foi criada como arquivo SQL e testada localmente.

## Diagnóstico do erro 400 em 30/11

- A inspeção da função hospedada confirmou `product-showcase` v9 sem as ações `draft_list` e `draft_save`; a lista de migrations hospedadas não contém `20261130193000_product_campaign_drafts`. O painel novo recebia `INVALID_REQUEST` ao tentar recuperar rascunhos.
- O cliente agora reconhece especificamente esse retorno, mantém o rascunho local, mostra que a sincronização aguarda a atualização do servidor e evita repetir a chamada por cinco minutos. Outros erros continuam registrados. Reiniciar o painel carregado é necessário para receber a correção.
- A imagem enviada pelo operador comprova que a opção de inspeção visual ficou marcada e a sessão assistida apareceu conectada. A captura via cliente local não ocorreu: a conexão falhou e, na nova tentativa, o descritor da sessão já não existia. A imagem também mostra rolagem global e interna, ainda fora do critério final do painel.

## Captura real autorizada

- A sessão renovada permitiu `capture-screen`: `output/inspecao-painel-autorizada.png`, 1264 × 681. A imagem foi aberta e revisada. Confirmou duas barras de rolagem, uma global e outra da área de campanhas.
- O layout passou a usar a altura disponível da janela, com cabeçalho, modo assistido e avisos fora da área de conteúdo; a rolagem global deixa de ser necessária, enquanto os controles extensos seguem acessíveis na área interna. A exigência final de navegação por seções, modais e paginação sem rolagem interna continua pendente. A alteração ainda precisa de captura visual no app reiniciado e revisão em outras resoluções.

## Acesso de desenvolvimento

- O login tem opção explícita de guardar a sessão por até uma hora entre reinicializações. `electron/auth-vault.cjs` usa o armazenamento seguro assíncrono do Electron no Windows; `src/services/authStorage.js` aplica o prazo fixo e remove o registro ao sair.
- Nesse modo, `src/services/developmentWrites.js` classifica chamadas de leitura e alteração. Alterações são bloqueadas até a pessoa usar **Autorizar envios** com o código do autenticador. A autorização dura até uma hora e não sobrevive à reinicialização. A regra é local ao app; outros clientes da conta não são afetados.
- A recuperação de sessão, a classificação de leituras e envios e a autorização separada por código foram cobertas por testes unitários; ainda falta validar o armazenamento protegido e o fluxo completo no Electron reiniciado. Foram executados 40 testes direcionados antes do teste adicional do botão de autorização, que também passou.

## Inspeção do app reiniciado

- Captura autorizada `output/inspecao-painel-reiniciado.png`, 1366 × 697, aberta e revisada. O cabeçalho mostra **Autorizar envios**, ainda sem autorização de envio, e a sessão assistida conectada. Na captura há uma barra de rolagem na área de campanhas; a barra global anterior não aparece.
- O comando local `status` respondeu com `assistantVersion: 3`, `userActive: false`, `saving: false` e sem mensagem de validação. A página indicada por esse comando não corresponde à tela capturada, então essa identificação não é evidência confiável de navegação.
- Não foi realizada operação de escrita nem publicação. A captura confirma o controle de envios na interface, mas não comprova restauração automática da sessão sem novo login nem o funcionamento do armazenamento protegido do Windows após nova reinicialização.

## Continuação de 01/12: imagens, temas e validação

- O painel ganhou biblioteca local compartilhada (`workspace.media`) e editor reutilizável no catálogo, nas ofertas de campanha e nas artes de tema. O arquivo enviado é preservado no campo `original`; a prévia otimizada usa o processamento existente. A remoção automática apaga somente a área de cor semelhante conectada à borda; pincel de apagar/restaurar e aprovação manual completam a revisão. A imagem substituída pertence somente ao item da campanha, salvo quando a opção separada **Atualizar também a imagem do catálogo** estiver marcada.
- A gestão local de temas permite criar, editar, duplicar, importar, exportar, remover e aplicar perfis com cores e três áreas de arte. O template protege logo, disposição dos cards e preços. A edição incrementa a revisão do perfil; aplicar copia um instantâneo para a campanha. A biblioteca em si ainda não é um registro remoto independente; o perfil aplicado e a imagem da oferta são enviados com o rascunho quando o servidor atualizado e a autorização de envios estiverem disponíveis.
- A apresentação pública recebeu suporte ao perfil aplicado e à imagem de campanha no site, Story 9:16 e PDF. As imagens usam encaixe proporcional. A arte personalizada ainda precisa de conferência visual e editorial com produtos e preços aprovados.
- Arquivos principais: `painel-local/src/ImageLibraryEditor.jsx`, `ImageLibraryEditor.css`, `ThemeManager.jsx`, `ThemeManager.css`, `services/imageBackground.js`, `services/themeProfiles.js`, `services/productDrafts.js`, `OfferCampaignPanel.jsx`, `CampaignItemsTable.jsx`, `bom-pra-voce-novo/src/Components/ProductOffers/{model.js,ProductOffers.jsx,ProductOffers.css,OfferStories.jsx,story.js,flyerPdf.js}` e `supabase/functions/{product-showcase/index.ts,_shared/productCampaign.ts}`. As migrations necessárias continuam `20261130190000_product_campaign_priorities.sql` e `20261130193000_product_campaign_drafts.sql`; não foram aplicadas no servidor hospedado.
- Validação: 118 testes do painel, 107 do site, teste de migrations em PostgreSQL em memória, builds do painel e do site e `git diff --check` passaram. Playwright não está instalado no checkout; nenhum teste E2E Playwright foi executado. O modal anterior foi capturado em 1440 × 900, 1280 × 720, 768 × 1024 e 390 × 844 e as quatro imagens foram abertas. Após o último build, o comando `status` confirmou `assistantVersion: 5`, mas a nova captura retornou `VISUAL_INSPECTION_NOT_AUTHORIZED`. A versão atual do editor e o ajuste do cabeçalho mobile ainda precisam de inspeção visual.
- Nenhuma campanha comercial foi publicada ou enviada ao servidor nesta continuação.
