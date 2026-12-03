# ADR: imagens por campanha e perfis de tema

Data: 01/12/2026. Estado: implementação local e sincronização dos rascunhos implantada; biblioteca independente e homologação visual pendentes.

## Decisão

Usar o catálogo existente como fonte dos produtos e um `imageOverride` opcional por item de campanha. O editor compartilhado preserva o arquivo original na biblioteca local, prepara uma imagem otimizada para uso e exige origem, direito de uso e revisão manual antes de aplicar. Atualizar a foto do catálogo exige uma opção separada, desmarcada por padrão. O processamento automático do fundo é limitado à cor conectada à borda e pode ser corrigido com pincel.

Usar perfis de tema com campos permitidos para nome, tema base, cores e artes de PC, mobile, Story e fundo A4 do panfleto. Logo, produtos recortados e preços permanecem no template. Uma campanha recebe uma cópia do perfil ao aplicar, para que uma edição posterior na biblioteca não altere silenciosamente o material já preparado. O número de revisão do perfil aumenta ao salvar uma edição. O contrato visual e operacional está em `docs/PADRAO-ARTES-TEMAS-OFERTAS.md`.

## Motivo e consequências

Os modelos de oferta e o armazenamento de imagem já existiam. Reutilizá-los mantém a validação de foto e a proporção dos produtos em site, Story e PDF. A imagem de campanha sobrepõe a do catálogo somente na montagem da campanha; o produto original fica intacto. As artes decorativas usam `object-fit: contain` ou desenho proporcional no canvas/PDF.

A biblioteca de mídia e a lista de perfis ainda são coleções do IndexedDB local. Quando o operador autoriza envios, o rascunho sincroniza a imagem aplicada e o perfil aplicado, mas as coleções independentes não são recuperadas em outro computador. Não considerar a gestão remota concluída até haver armazenamento de originais, tabelas, permissões, histórico e teste real de recuperação. As migrations de prioridades e rascunhos foram aplicadas no ambiente hospedado em 01/12; a homologação pelo painel autenticado ainda está pendente.

## Validação e limites

Testes de componentes cobrem revisão obrigatória, opção de atualizar catálogo, edição/duplicação de temas e validação de perfil. Testes de modelo cobrem sobreposição sem mutar o catálogo. O algoritmo de fundo tem teste de conectividade. O teste local de migrations cobre exclusão de rascunhos, vencimento isolado e campanha sem itens válidos. O editor foi inspecionado na janela Electron em PC e mobile; os nomes cortados na biblioteca receberam ajuste CSS ainda sem nova captura do build reiniciado. Faltam Playwright, revisão da arte exportada com ofertas aprovadas e teste de escrita/recuperação no servidor hospedado. Nenhuma campanha comercial foi publicada.
