# Modo assistido do painel local

## Acesso de desenvolvimento por uma hora

No login, **Manter acesso por 1 hora (desenvolvimento)** é opcional. A sessão é salva criptografada com a proteção do Windows e pode ser recuperada após reiniciar o app somente até completar uma hora do login. **Sair** remove a sessão salva. O app não grava senha nem código do autenticador.

Enquanto esse modo estiver ativo, leituras e edições locais continuam disponíveis, mas envios de alterações ao servidor ficam bloqueados. Use **Autorizar envios** no cabeçalho e informe o código do autenticador. Essa autorização dura até uma hora na janela atual; reiniciar o app a revoga. Rascunhos e produtos editados permanecem locais enquanto o envio está bloqueado. A autorização de envios é separada da autorização do modo assistido e da inspeção visual.

## Inspeção visual de desenvolvimento

Em **Configurações**, use **Autorizar modo assistido** e informe o código do autenticador. Depois, marque separadamente **Autorizar inspeção visual de desenvolvimento nesta sessão**. O primeiro botão apenas abre a autorização do modo assistido; ele não autoriza a captura. A permissão visual fica desativada por padrão e é revogada ao desconectar, bloquear o computador ou fechar o app. O comando só captura a janela visível do painel pelo canal local autenticado do modo assistido. Não abre o painel na rede nem publica dados.

Para salvar uma captura local, com o painel aberto e a permissão marcada:

```powershell
node painel-local/scripts/assistant-client.mjs '{"action":"capture-screen"}' 'D:\GitHub\Bom-pra-voce\output\inspecao-painel.png'
```

O comando retorna somente caminho e dimensões; a imagem fica no arquivo informado. Confira a tela antes de compartilhar a captura, pois ela pode incluir dados de produtos ou da conta. Se a permissão estiver desligada, a resposta é `VISUAL_INSPECTION_NOT_AUTHORIZED`.

Guia operacional permanente para continuar cadastros sem redescobrir o fluxo. Este documento descreve somente a operação local; salvar produto ou campanha não publica no site.

## Localização fixa

- Aplicativo: `painel-local/`
- Controle do modo assistido: `painel-local/electron/assistant.cjs`
- Cliente local: `painel-local/scripts/assistant-client.mjs`
- Formulário e catálogo: `painel-local/src/OfferCampaignPanel.jsx`
- Imagens preparadas: `imagens-produtos-cadastro/2026-11-03/01_CANDIDATAS_CONFERIDAS/`
- Ordem, GTIN e descrição: `imagens-produtos-cadastro/2026-11-03/LISTA-CADASTRO.csv`
- Imagens rejeitadas ou sem correspondência: `imagens-produtos-cadastro/2026-11-03/REVISAR/`
- Registro de defeitos: `docs/BUGS-MODO-ASSISTIDO.md`

## Navegação para inspeção

A partir da raiz do repositório, com o modo assistido autorizado, use os comandos abaixo para trocar de tela sem criar, salvar ou publicar dados. A navegação preserva rascunhos. A ação de captura exige adicionalmente a permissão de inspeção visual em **Configurações**.

```powershell
node painel-local/scripts/assistant-client.mjs '{"action":"navigate-calendar"}'
node painel-local/scripts/assistant-client.mjs '{"action":"calendar-month","direction":"next"}'
node painel-local/scripts/assistant-client.mjs '{"action":"navigate-campaigns"}'
node painel-local/scripts/assistant-client.mjs '{"action":"campaign-list-page","direction":"next"}'
node painel-local/scripts/assistant-client.mjs '{"action":"open-campaign","title":"Natal à mesa"}'
node painel-local/scripts/assistant-client.mjs '{"action":"navigate-campaign-section","section":"period"}'
node painel-local/scripts/assistant-client.mjs '{"action":"open-theme-library"}'
node painel-local/scripts/assistant-client.mjs '{"action":"scroll-content","direction":"end"}'
node painel-local/scripts/assistant-client.mjs '{"action":"open-theme-editor"}'
node painel-local/scripts/assistant-client.mjs '{"action":"open-image-editor"}'
node painel-local/scripts/assistant-client.mjs '{"action":"close-image-editor"}'
node painel-local/scripts/assistant-client.mjs '{"action":"close-theme-library"}'
node painel-local/scripts/assistant-client.mjs '{"action":"scroll-content","direction":"start"}'
node painel-local/scripts/assistant-client.mjs '{"action":"capture-viewport","width":390,"height":844}' 'D:\GitHub\Bom-pra-voce\output\painel-mobile.png'
```

`open-campaign` só abre uma campanha com título exato e único visível na página atual. `section` aceita `period`, `theme`, `products` ou `review`; `scroll-content` aceita `start`, `end`, `up` ou `down`. `calendar-month` aceita `previous`, `next` ou `today`; `campaign-list-page` aceita `previous` ou `next`. Esses comandos apenas navegam. O comando `status` informa página, seção e posição vertical. Ações manuais pausam os comandos por alguns segundos.

`open-theme-library` e `close-theme-library` abrem e fecham o seletor, sem escolher tema. Com o modal aberto, `scroll-content` rola a área interna do modal; com o editor de imagens aberto, rola o editor. `open-theme-editor` abre o formulário de um tema novo, `open-image-editor` abre a escolha de arte, e `close-image-editor` fecha somente esse editor. Esses comandos não salvam ou aplicam imagens e temas. `capture-viewport` exige a permissão visual, emula temporariamente o tamanho informado (320–1920 × 480–1920), captura o PNG e restaura a tela original. A emulação não altera permanentemente o tamanho da janela nem substitui teste em dispositivo físico.

## Regras que não devem ser redescobertas

1. A sessão assistida dura uma hora e exige AAL2 recente.
2. A interação manual pausa a automação por alguns segundos; repetir somente depois de `userActive: false`.
3. A autorização do modo assistido não equivale à autorização da imagem. Use `set-image-authorization` somente após confirmação expressa do operador.
4. A origem padronizada das imagens geradas deste lote é `Inteligência artificial`.
5. Anexar imagem deve retornar `processed: true` antes de salvar.
6. Salvar deve retornar `saved: true` e o total do catálogo. Não considerar apenas `ok: true` como prova.
7. `navigate-products` volta ao catálogo e preserva o rascunho.
8. Somente `cancel-product` ou o botão **Cancelar** descarta o rascunho.
9. Produto duplicado deve ser identificado pelo GTIN/código; nunca sobrescrever para contornar a validação.
10. Nenhuma ação do modo assistido publica campanha, altera preço ou confirma foto como revisada.
11. Antes de iniciar um lote, `status` deve retornar `assistantVersion: 5`. Ausência ou versão diferente significa que o painel aberto usa um build antigo: reiniciar antes de operar.
12. `assistantScript` já é um template literal. Não usar crases ou `${...}` dentro do JavaScript incorporado sem escape; preferir concatenação e executar `node --check electron/assistant.cjs` antes de reiniciar o painel.
13. No cadastro automatizado, anexar e processar a imagem antes de preencher `imageSource`. O processamento atualiza o estado do produto e uma origem preenchida cedo demais pode ser substituída pelo estado anterior.
14. `USER_ACTIVE` significa que aquela ação não foi executada. Repetir somente a ação recusada depois de `userActive: false`.
15. Se `saving: true`, não repetir `save-product`, mesmo após o limite de 30 segundos. Consultar `status` até a página voltar para `Produtos`.

## Sequência padronizada de cadastro

Execute a partir da raiz do repositório. O JSON abaixo é um modelo; substitua os valores pelo item da lista.

```powershell
node painel-local/scripts/assistant-client.mjs '{"action":"status"}'
node painel-local/scripts/assistant-client.mjs '{"action":"open-new-product"}'
node painel-local/scripts/assistant-client.mjs '{"action":"fill-product","product":{"name":"NOME","code":"GTIN","brand":"MARCA","content":"CONTEUDO","category":"CATEGORIA","barcode":"GTIN"}}'
node painel-local/scripts/assistant-client.mjs '{"action":"attach-image","path":"CAMINHO_ABSOLUTO_DA_IMAGEM"}'
node painel-local/scripts/assistant-client.mjs '{"action":"set-image-authorization","authorized":true}'
node painel-local/scripts/assistant-client.mjs '{"action":"fill-product","product":{"imageSource":"Inteligência artificial"}}'
node painel-local/scripts/assistant-client.mjs '{"action":"status"}'
node painel-local/scripts/assistant-client.mjs '{"action":"save-product"}'
node painel-local/scripts/assistant-client.mjs '{"action":"status"}'
```

Categorias aceitas: `hortifruti`, `acougue`, `mercearia`, `bebidas`, `limpeza`, `higiene`, `padaria`, `frios` e `utilidades`.

## Auditoria e substituição de fotos existentes

Com o modo assistido autorizado, `audit-product-images` lista código, nome, revisão e estado de aprovação dos produtos locais. `read-product-image` exporta uma foto original para conferência sem alterar o cadastro. O cliente aceita apenas imagens públicas do armazenamento de produtos configurado ou imagens locais em data URL.

```powershell
node painel-local/scripts/assistant-client.mjs '{"action":"audit-product-images"}'
node painel-local/scripts/assistant-client.mjs '{"action":"read-product-image","id":"UUID_DO_PRODUTO"}' 'D:\GitHub\Bom-pra-voce\output\foto-original'
node painel-local/scripts/assistant-client.mjs '{"action":"navigate-products"}'
node painel-local/scripts/assistant-client.mjs '{"action":"open-product","code":"CODIGO_EXATO"}'
```

No formulário aberto, use `attach-image` com o PNG revisado, restaure a origem e a autorização previamente confirmadas, confira `status` e use `save-product`. Trocar a foto deixa `imageApproved` falso. Para iniciar a revisão, use `open-photo-review` no catálogo; o operador informa o código de segurança na janela do painel. Após abrir a revisão, confira a imagem exibida e seu código antes de cada `approve-photo`, depois avance com `next-photo`. A aprovação e o salvamento locais não publicam uma campanha. A sincronização dos produtos com o servidor exige **Autorizar envios** separadamente.

```powershell
node painel-local/scripts/assistant-client.mjs '{"action":"open-photo-review","code":"CODIGO_EXATO"}'
node painel-local/scripts/assistant-client.mjs '{"action":"approve-photo","code":"CODIGO_EXATO"}'
node painel-local/scripts/assistant-client.mjs '{"action":"next-photo"}'
```

## Critérios de confirmação

Antes de preencher:

- `assistantVersion` deve ser `5`;
- `page` deve ser `Produtos`;
- `form` deve ser `null`;
- registrar o `catalogCount` inicial.

Antes de salvar:

- nome, código e GTIN devem corresponder ao mesmo item;
- `hasImage` deve ser verdadeiro;
- `imageAuthorized` deve refletir a decisão expressa do operador;
- `imageProcessing` deve ser falso.
- `saving` deve ser falso antes de iniciar outra ação; se verdadeiro, apenas aguardar.
- `validationMessage` deve estar vazio; se houver conteúdo, corrigir a causa antes de repetir o salvamento.
- `invalidFields` deve estar vazio. A validação nativa do navegador ocorre antes do React e pode bloquear o envio mesmo sem `validationMessage`.

Depois de salvar:

- o comando deve retornar `saved: true`;
- a página deve voltar para `Produtos`;
- em cadastro novo, `catalogCount` deve aumentar em um;
- em duplicidade, interromper o item e conferir o catálogo; não preencher o próximo produto sobre o formulário atual.

## Recuperação segura

- Sessão expirada: o operador reativa o modo assistido; não automatizar o código autenticador.
- `USER_ACTIVE`: aguardar e repetir somente a ação que não foi executada.
- Rascunho correto ainda aberto: usar `navigate-products` para preservar.
- Rascunho comprovadamente duplicado ou incorreto: usar `cancel-product` somente com essa intenção explícita.
- Imagem não processada em 30 segundos: manter o rascunho, registrar em `docs/BUGS-MODO-ASSISTIDO.md` e não salvar.
- Estado visível diferente do retornado pelo cliente: parar, reiniciar o painel e autorizar nova sessão; não continuar por suposição.

## Inclusão de lista na campanha

Na campanha, abra o catálogo e expanda **Incluir produtos por lista**. Cole um nome exato, código interno ou GTIN por linha. O painel separa:

- pronto para incluir;
- não encontrado;
- ambíguo;
- já presente na campanha;
- cadastro que ainda precisa de revisão.

Somente itens marcados como prontos entram na campanha. Preço, unidade e vencimento continuam pendentes para conferência do operador.

## Validação após mudanças

```powershell
cd painel-local
node --test electron/assistant.test.cjs
npm test
npm run build
```

Reinicie o aplicativo após alterar `electron/assistant.cjs` ou gerar um novo build. Uma janela já aberta não recebe automaticamente o novo processo principal.

## Estado confirmado em 04/11/2026

- Catálogo local confirmado com 28 produtos.
- Lote `imagens-produtos-cadastro/2026-11-03/LISTA-CADASTRO.csv` concluído para todos os itens com foto disponível.
- O GTIN `7898575692958` continua sem cadastro de imagem porque a foto correta do Casaflor Mistérios do Oriente não foi encontrada.
- Os produtos deste lote permanecem com revisão visual pendente; cadastro local não equivale a publicação.
