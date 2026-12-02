# ADR: períodos prontos e inspeção de viewports no painel local

## Contexto

O calendário oferecia temas, mas criar Natal ou Ano Novo exigia preencher nome e fim do período manualmente. A janela Electron tem largura mínima de 960 px; reduzir a janela não permite verificar CSS de tablet e celular.

## Decisão

- Manter sugestões de período em `painel-local/src/campaignPeriodTemplates.js`, separadas dos 21 temas. Selecionar uma sugestão cria ou abre somente um rascunho, com produtos e preços vazios. O operador pode ajustar as datas. O período não ativa nem publica a campanha.
- Reutilizar o wizard e o catálogo existentes. O botão da lista que promete períodos e temas abre o calendário.
- Para inspeção autorizada, o modo assistido pode abrir/fechar a biblioteca de temas sem escolher um tema e capturar temporariamente viewports de 320–1920 px de largura. O depurador do Electron aplica `Emulation.setDeviceMetricsOverride`, captura o PNG e limpa a emulação em `finally`. O comando exige a autorização visual já existente.

## Limites e verificação

O emulador testa CSS responsivo, mas não substitui um dispositivo físico. A ação de captura não altera campanhas nem autoriza envios. Foram executados 113 testes do painel, 9 testes do assistente, o teste de migrations em PostgreSQL em memória e build Vite. A inspeção do modal e das novas resoluções na janela reiniciada continua pendente. As migrations e a função hospedadas ainda não foram aplicadas.
