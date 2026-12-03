# Importação de temas: proposta para uma próxima implementação

## Situação atual

O campo **Importar tema JSON** foi retirado da interface. O formato técnico atual não explica ao operador quais artes serão usadas nem permite revisar o resultado antes de salvar. A escolha de temas prontos e a edição de temas locais continuam disponíveis na etapa **Tema visual**. A composição final deve ser conferida na etapa **Conferência**, que usa os dados reais da campanha.

## Fluxo desejado

1. Oferecer **Importar tema** somente quando houver um pacote de tema documentado, versionado e exportável pelo próprio painel. Não expor JSON cru ao operador.
2. Selecionar um único pacote e mostrar, antes de gravar, nome, tema base, cores e artes para computador, celular e Story. Indicar campos ausentes e incompatibilidades.
3. Validar formato, versão, tamanho, tipo de cada arquivo, dimensões e limites de imagem. Rejeitar caminhos externos, referências remotas inesperadas, scripts e campos desconhecidos que alterem áreas protegidas do template.
4. Mostrar uma conferência com o mesmo renderizador usado pela campanha, em computador e celular. Não usar produtos, preços ou textos fictícios como se fossem prévia fiel.
5. Detectar conflito de nome ou identidade; oferecer importar como cópia, com novo identificador. Salvar localmente apenas após confirmação explícita. A importação não aplica o tema à campanha nem publica conteúdo.
6. Se qualquer arquivo falhar, manter a biblioteca e a campanha intactas e apresentar o erro específico. Registrar testes para pacote válido, versão incompatível, arquivo corrompido, arte inválida e conflito.

## Decisões pendentes

- Definir se o pacote será ZIP com manifesto ou outro contêiner que inclua as artes, em vez de depender de caminhos locais ou URLs.
- Definir limites de tamanho e proporções por superfície usando os requisitos reais do renderizador e da publicação.
- Definir migração para versões futuras do esquema e política de exportação de temas já salvos.
