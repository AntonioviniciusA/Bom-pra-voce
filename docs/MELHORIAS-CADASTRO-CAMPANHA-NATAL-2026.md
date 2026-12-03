# Melhorias para cadastrar ofertas por lista

## Situação observada em 02/12/2026

- A inclusão por lista recebe somente nomes, códigos internos ou GTINs. Preço, unidade e vencimento precisam ser preenchidos em outra tela, produto por produto.
- O rascunho **Festival de Ofertas Natalinas** está com término em **18/12/2026**, enquanto a lista recebida informa **24/12/2026**. O período deve ser conferido antes de publicar.
- O campo de vencimento aceita uma data completa. A lista contém vencimentos informados apenas por mês e ano; o painel não deve converter esses valores em um dia presumido.
- Códigos internos `01`, `02` e `03` exigem a escolha explícita de identificação por PLU e um motivo para a ausência de GTIN informado.
- O modo assistido foi ampliado para preencher códigos internos, lista de produtos, preços, unidades e datas por campos identificados. A janela Electron precisa ser reiniciada para carregar essas ações.

## Melhoria recomendada

Adicionar à campanha uma importação estruturada com colunas **código**, **preço**, **unidade** e **vencimento**, além de prévia antes da confirmação. A prévia deve mostrar correspondência exata do produto, duplicidades, validade incompleta, conflitos com itens existentes e alterações que serão aplicadas. Confirmar a prévia deve atualizar somente o rascunho da campanha, sem publicar.

Para vencimentos parciais, aceitar **MM/AAAA** como dado distinto de **DD/MM/AAAA** e manter o dia pendente de conferência. Para produtos sem vencimento informado, deixar o campo pendente; não marcar automaticamente “Produto sem vencimento”.

Após a confirmação, mostrar um resumo persistente com quantos itens foram incluídos, atualizados, ignorados e bloqueados, e se o rascunho está apenas local ou sincronizado. Isso permitiria revisar o lote sem repetir buscas e reduziria erros de digitação.
