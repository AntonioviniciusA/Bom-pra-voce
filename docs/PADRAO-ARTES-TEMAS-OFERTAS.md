# Padrão das artes de ofertas por tema

Estado em 03/12/2026: implementado localmente no painel e nos geradores do site; publicação e homologação com campanha real pendentes.

## Fonte de controle

O operador escolhe o tema base e pode criar um perfil em **Meus temas** no painel. O perfil tem `name`, `baseKey`, `accent`, `background`, `desktopArt`, `mobileArt`, `storyArt` e `flyerArt`. Salvar aumenta `revision`; **Aplicar nesta campanha** copia o perfil para a campanha. Alterar depois a biblioteca não muda uma campanha já preparada. Campos de imagem vazios usam o recurso do tema base, quando existir.

O site lê `theme_key` e `themeProfile` da campanha. `exportTheme` resolve os recursos para a geração. A prévia A4 na revisão do painel chama o mesmo `createCampaignFlyerPdf` usado pelo download do site. O tema deve controlar as artes decorativas; produtos, preços, título, datas, condições e logo são desenhados a partir dos dados da campanha e do template.

## Arquivos de fundo

| Campo do painel | Uso | Preparação |
| --- | --- | --- |
| PC e notebook (`desktopArt`) | Fundo decorativo da vitrine em tela larga; alternativa para cabeçalho e rodapé do PDF quando não há `flyerArt` | Composição horizontal, sem produtos ou texto de oferta |
| Tablet e mobile (`mobileArt`) | Fundo decorativo da vitrine em telas estreitas | Composição vertical adaptada à interface |
| Story e arte 9:16 (`storyArt`) | Arte decorativa opcional da exportação vertical | 1080 × 1920 como proporção de referência; preservar espaço para conteúdo dinâmico |
| Fundo do panfleto A4 (`flyerArt`) | Fundo decorativo da página inteira do PDF | Retrato A4, proporção 1:√2; referência local 1055 × 1491 px; preferir 1240 × 1754 px ou maior na mesma proporção |

`flyerArt` cobre a página inteira. O gerador faz corte proporcional nas bordas se a razão do arquivo diferir de A4. Portanto, manter logo, enfeites importantes e elementos legíveis afastados das bordas e deixar livres as áreas centrais de produtos e textos. O fundo pode conter cores, texturas e ornamentos; não deve conter produto, logo, título, datas, preços, texto legal ou chamadas fixas. Esses elementos mudam conforme a campanha e são inseridos pelo gerador. Os fundos A4 padrão ficam em `bom-pra-voce-novo/src/images/offer-themes/natal/panfleto-a4-fundo.png` e `bom-pra-voce-novo/src/images/offer-themes/black-friday/panfleto-a4-fundo.png`.

O Story usa um fundo vertical do tema base (`storyBackground`) quando disponível. Uma `storyArt` escolhida no painel substitui esse fundo e cobre a arte 9:16 inteira, por trás dos dados dinâmicos. Na ausência de ambos, a arte mobile do tema aparece como decoração superior. O fundo base ainda não possui campo independente no painel; `storyArt` é a personalização oferecida ao operador. Produto, logo, título, preço e condições continuam sendo inseridos pelo gerador.

## Imagem do produto

Todo produto exportado deve ser um recorte com transparência, sem fundo branco ou retângulo opaco. O painel deve preparar e aprovar a imagem correta do item antes de aplicar a campanha. O gerador confere a transparência nos quatro cantos da imagem; se falhar, bloqueia a exportação com mensagem para corrigir a foto no painel. Essa checagem é uma proteção mínima, não substitui a revisão visual do recorte completo.

Cada item da campanha deve identificar um produto distinto por ID ou código. O PDF bloqueia produtos repetidos ou sem identificação. Não repetir a mesma foto para preencher páginas. O PDF coloca até quatro produtos por página em duas colunas e duas linhas; a última página pode ter menos de quatro.

## Composição e exportação

- Arte vertical: canvas 1080 × 1920, produto recortado, conteúdo dinâmico da campanha e tema resolvido pelo painel.
- Panfleto: página A4 retrato, canvas 1240 × 1754, até quatro ofertas por página. Fundo, logo, título, vigência, produtos, descrições, preços e rodapé são compostos em camadas.
- Se o fundo A4 selecionado não carregar, a exportação falha com erro visível. Não substituir silenciosamente por uma arte diferente.
- A prévia do painel deve ser gerada após aplicar o perfil e preparar os produtos; o arquivo baixado no site deve usar os mesmos dados publicados.

## Conferência antes de publicar

1. Gerar a prévia do PDF no painel e os downloads PNG e PDF em servidor local.
2. Abrir o resultado final; verificar proporção, composição, legibilidade, logo, preços, vigência, condições e fidelidade ao tema do site.
3. Conferir todas as páginas, sobretudo a primeira e a última, e confirmar que cada produto corresponde ao item e não possui fundo.
4. Se um arquivo necessário não carregar ou a arte não respeitar a proporção e a composição, corrigir a causa antes de substituir ou publicar a arte.

Os testes e builds locais não substituem a homologação no painel autenticado e no site publicado. O PDF atual é composto como imagem por página; seu conteúdo não é texto selecionável no leitor de PDF.
