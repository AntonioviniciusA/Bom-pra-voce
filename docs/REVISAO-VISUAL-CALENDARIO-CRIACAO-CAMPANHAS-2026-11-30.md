# Revisão visual: calendário e criação de campanhas

Data: 30/11/2026. Escopo: app local em 1366 × 697, código deste checkout e planos sazonais existentes. Esta revisão documenta o que foi visto e o que falta; não publica campanhas.

## Evidência e limite

- Capturas reais da janela autorizada: [`output/inspecao-criacao-campanha.png`](../output/inspecao-criacao-campanha.png) mostra o início do calendário; [`output/inspecao-calendario-atual.png`](../output/inspecao-calendario-atual.png) mostra dezembro; [`output/inspecao-editor-campanha.png`](../output/inspecao-editor-campanha.png) mostra a parte inferior de um editor; [`output/inspecao-periodo-tema.png`](../output/inspecao-periodo-tema.png) mostra os campos de um rascunho genérico. Os nomes dos arquivos descrevem o objetivo da captura, não garantem que todas pertençam ao mesmo rascunho.
- As imagens de `docs/painel-novembro-2026-10-29/` são estudos antigos, úteis para comparar a direção visual. Não são prova do estado atual.
- As capturas desta revisão foram feitas com o modo assistido v3, que permitia captura e algumas ações de produto, mas não navegação entre calendário e editor. A navegação observada foi feita pelo operador; nenhuma alteração de campanha ou publicação foi feita pelo agente nesta inspeção. Depois desta revisão, foram acrescentados comandos de navegação restritos na v4; precisam de reinicialização e validação na janela real. A parte superior dos campos de **Período e tema** foi capturada; o seletor de tema fica abaixo da dobra e foi conferido no código.

## Achados verificáveis

| Área | Estado atual | Consequência |
|---|---|---|
| Calendário | Em dezembro de 2026, mostra “Nenhuma campanha neste mês”, mês, legenda e um seletor “Tema do novo rascunho”. | O calendário não oferece Natal e Ano Novo como períodos prontos para selecionar. |
| Criação pelo calendário | `CampaignCalendar` chama `onNew` com o primeiro dia do mês e o tema escolhido. `addCampaign` usa `blankCampaign`, deixando o fim vazio e o título “Nova campanha”. | Escolher dezembro e clicar **Criar rascunho** ainda obriga a completar período e nome manualmente. Uma captura do editor mostra `01/12/2026 a A definir`; outra captura mostra um rascunho genérico com ambas as datas vazias. Não se comprovou que eram o mesmo rascunho. |
| Catálogo de temas | Existem 21 temas estáticos em `seasonalThemes.js`, e o seletor permite qualquer tema em qualquer mês. | Há escolha de aparência, mas ainda não há um calendário de campanhas reutilizáveis com período, título e tema já associados. |
| Atalho de Natal | `prepareChristmas` cria “Natal à mesa”, 01–25/12/2026, se ainda não existir. | É uma exceção específica na lista de campanhas, não um modelo selecionável pelo calendário; Ano Novo 2027 não tem atalho equivalente. |
| Lista de campanhas | O botão **Ver catálogo de temas prontos** chama `addCampaign()` diretamente. | O rótulo promete um catálogo, mas abre um rascunho padrão vazio. |
| Editor | Há seções **Período e tema**, **Produtos** e **Prévia e publicação**, seleção de tema e ajuste de datas; o catálogo de produtos é reutilizável. A captura de **Período e tema** mostra nome “Nova campanha”, tipo “Oferta semanal”, prioridade 50 e datas vazias. | A base funcional existe, porém o ponto de entrada ainda começa por uma campanha genérica, e não por um período escolhido. O tema fica abaixo da dobra, exigindo rolagem para escolher. |
| Rolagem | Nas capturas do calendário há rolagem interna. Na captura do editor aparecem barras global e interna. | A meta de uma tela principal sem rolagem ainda não foi alcançada em todos os estados; não basta ocultar barras. |
| Tema e imagem | `SeasonalThemePicker` usa imagens e regras importadas do site. O pacote local tem 10 arquivos em `imagens-tema-sazional`; Natal e Ano Novo têm materiais derivados no projeto. | Falta biblioteca/editoração no painel para modificar layout, criar tema ausente e trocar uma imagem só nesta campanha, preservando a original. |

## Fluxo desejado, aproveitando o que existe

1. **Calendário primeiro.** Exibir faixas ou cartões de períodos planejados no mês e uma lista compacta de campanhas efetivamente salvas. Ao selecionar **Natal 2026** ou **Ano Novo 2027**, abrir uma prévia do modelo com nome, datas sugeridas, tema, artes disponíveis e pendências. O mês sugere; não ativa nada sozinho.
2. **Criar a partir do período.** A ação **Usar este período** cria ou abre o rascunho correspondente com `templateKey`, título, tipo, tema, início e fim preenchidos. Datas podem ser ajustadas antes de incluir produtos. Evitar duplicar o mesmo modelo por acidente; oferecer **Duplicar** explicitamente para outra campanha. Um cartão **Período personalizado** mantém a criação livre.
3. **Adicionar produtos.** Após confirmar período e tema, levar à seção Produtos. Reutilizar busca, lista e inclusão já implementadas; oferecer **Cadastrar produto** quando não existir no catálogo. Preço, unidade, validade, identidade e foto precisam de revisão individual. Não criar produtos ou preços fictícios.
4. **Editar imagens e aparência.** Reutilizar o template protegido e seus slots editáveis. Para foto de oferta, o padrão é substituir **somente nesta campanha**; **Atualizar também o catálogo** deve ser uma ação separada e explícita, com revisão. Guardar original, encaixar proporcionalmente e mostrar notebook, tablet, celular e Story 9:16. Fundo removido automaticamente sempre passa por revisão manual.
5. **Revisar e publicar.** Validar período, prioridade e conflitos de produto com campanhas simultâneas; conferir site, Story, imagem de compartilhamento e PDF derivados do mesmo snapshot. Salvar rascunho não publica. Agendar/publicar exige ação explícita e autorização de envio no modo de desenvolvimento.

## Conteúdo inicial do calendário

| Modelo | Período sugerido | Tema | Situação |
|---|---|---|---|
| Natal 2026 | 01/12/2026–25/12/2026 | `natal` | O atalho local já preenche esses dados; mover para o catálogo de períodos do calendário. Artes disponíveis exigem revisão editorial final. |
| Ano Novo 2027 | 26/12/2026–01/01/2027 | `ano-novo` | Criar modelo equivalente, sem produtos ou preços automáticos. Artes disponíveis exigem revisão editorial final. |
| Oferta normal | Datas escolhidas pelo operador | `padrao` | Modelo permanente, sem data presumida. |
| Outros períodos sazonais | Sugestões configuráveis por ano | Tema correspondente entre os 21 existentes | Recuperar do catálogo de temas; datas móveis não devem ser fixadas por mês. |

Natal e Ano Novo devem aparecer no calendário de dezembro mesmo sem rascunho. A presença do modelo é distinta dos estados **rascunho**, **agendada**, **ativa** e **encerrada**. Uma campanha vigente deve vir da versão publicada no servidor, não de um rascunho local. Não publicar comercialmente sem revisão e autorização.

## Trabalho necessário no código

1. Extrair os modelos de período de `OfferCampaignPanel.jsx` para um registro versionado, com ID estável, ano, datas sugeridas e `theme_key`. Reaproveitar `blankCampaign`, `prepareChristmas`, `prepareNovemberCampaigns` e `seasonalThemes`; remover os atalhos excepcionais depois de migrar seus usos.
2. Reformar `CampaignCalendar`: mês com períodos sugeridos e campanhas existentes, estados visualmente distintos, seleção do período, prévia e ação **Usar este período**. `addCampaign` deve aceitar o modelo completo em vez de apenas o primeiro dia e o tema. Corrigir o botão da lista cujo rótulo não corresponde à ação.
3. Ajustar o editor para começar em **Período e tema** com resumo compacto; manter ações e validações acessíveis sem barra global ou controles cortados. Modal paginado para lista de produtos e biblioteca de temas; testar altura de 640 e 697 px, além de tablet/mobile.
4. Evoluir o tema de chave estática para registro versionado de composição e assets, sem permitir que campos editáveis alterem logo, preço ou embalagem. Implementar criação, edição, duplicação, importação e exportação com validação de manifesto, prévias e histórico.
5. Implementar biblioteca central e variantes de imagem por campanha, com revisão de fundo e opção separada de atualização do catálogo. `imagens-tema-sazional` é fonte para inventário e seleção, não publicação automática; os manifestos de Natal e Ano Novo ainda marcam `editorialApproval: pending-user-review`.
6. Homologar migrations e função `product-showcase` pendentes no servidor antes de depender da sincronização de rascunhos. Validar seleção → rascunho → produtos → prévia → persistência → publicação agendada com Playwright e captura real em 1366×768, 1280×720, 390×844, 360×800 e 430×932.

## Critérios de aceite

- Em dezembro de 2026, o operador vê Natal e Ano Novo antes de criar qualquer rascunho; dois cliques no modelo escolhido abrem uma campanha com período, título e tema prontos, ainda sem produtos/preços.
- Um modelo ausente pode ser criado e salvo pelo painel; alterar uma arte gera nova versão sem sobrescrever original ou outras campanhas. A foto de uma oferta pode mudar sem modificar o catálogo.
- Todos os campos e ações cabem em seções, modais ou páginas acessíveis por teclado; nenhuma rolagem global aparece e nada fica cortado em notebook, tablet ou celular.
- Site, Story 9:16, compartilhamento e PDF usam a mesma versão aprovada. Rascunho local nunca é mostrado como campanha ativa. A próxima campanha agendada assume após o encerramento, ou volta a identidade normal quando não houver outra válida.

Referências locais: `docs/vitrine-sazonal-2026-10-24/01-painel-produtos-promocoes.md`, `02-imagens-formatos-aprovacao.md`, `04-temas-materiais.md`, `06-stories-compartilhamento.md`, `assets-v1/{natal,ano-novo}/manifesto.json` e o plano consolidado do chat **Ajustar temas sazonais**. Este documento trata as propostas do chat como requisitos fornecidos pelo usuário; as afirmações sobre o estado atual vêm das capturas e do código local.
