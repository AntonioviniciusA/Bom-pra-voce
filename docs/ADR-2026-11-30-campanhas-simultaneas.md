# ADR: campanhas de produtos simultâneas

Data: 30/11/2026. Estado: migration aplicada no servidor hospedado em 01/12/2026; homologação comercial pendente.

## Contexto

`20261029170000_product_campaign_exclusivity.sql` rejeitava qualquer período de campanhas publicadas que se sobrepusesse. Isso impedia campanhas simultâneas mesmo quando tinham produtos diferentes. A vitrine pública já renderiza uma lista de campanhas vigentes.

## Decisão

A migration `20261130190000_product_campaign_priorities.sql` mantém a trava transacional e passa a rejeitar somente a publicação do mesmo `product.id` em campanhas publicadas com períodos sobrepostos. Campanhas com produtos distintos coexistem. `priority` é um inteiro entre 0 e 100 no snapshot publicado, com padrão 50; a consulta pública ordena por prioridade decrescente, depois início e ID. Prioridade controla ordem, não autoriza preços simultâneos conflitantes para o mesmo produto.

O painel mostra conflito por produto e permite editar a prioridade. A duplicação cria um novo rascunho local e novos IDs para os itens. Publicação continua explícita e usa o fluxo protegido existente.

## Consequências

O agendamento existente ativa automaticamente campanhas publicadas válidas e retira as encerradas por consulta ao relógio do servidor. Quando nenhuma campanha está vigente, o site usa o estado normal já implementado. A migration preserva snapshots e histórico existentes. Campanhas legadas sem `priority` são exibidas como prioridade 50. Cada produto com vencimento é retirado da resposta pública no dia seguinte ao seu vencimento, no fuso de São Paulo. Os outros produtos da mesma campanha continuam visíveis. Uma campanha sem produtos válidos não é retornada ao site.

O conflito entre dois produtos equivalentes cadastrados com IDs distintos ainda depende da validação de identidade do catálogo. As migrations de prioridades e de ocultação das campanhas vazias foram aplicadas no Supabase em 01/12/2026. O teste local PostgreSQL cobre a retirada isolada e a ocultação; ainda é necessário homologar o agendamento com ofertas reais aprovadas.
