# Atualizações

Registro do que cada máquina (empresa / casa) mudou no projeto. Ler antes de começar a trabalhar.

# Diário

### 2026-12-11 — [empresa] — Publicado: imprimir todos / selecionar quem imprimir na Tabela de Entregas
- Usuário falou "pode subir": branch `imprimir-marcados` juntado no `main` e publicado (detalhes na entrada abaixo). Branch apagado.
- **Pendente:** Sofia testar: Imprimir ▾ → Selecionar quem imprimir → marcar 2 → Imprimir 2 marcados.

### 2026-12-11 — [empresa] — Tabela de Entregas: imprimir só os clientes marcados (branch `imprimir-marcados`, ainda NÃO publicado)
- **Pedido (áudio da Sofia, transcrito pelo Gemini):** às vezes uma folha suja ou rasga; queria marcar só 2–3 pessoas e imprimir só elas, sem imprimir a tabela toda de novo.
- **O que mudou** (`src/pages/DeliveriesTable.tsx`): o botão **Imprimir ▾** abre duas opções: **"Imprimir todos"** (igual antes) e **"Selecionar quem imprimir"**. Selecionando, aparece a caixinha **"Imprimir este"** em cima do nome de cada cliente (não sai no papel); o botão vira **"Imprimir N marcados"** e a impressão sai só com eles (os outros ficam `print:hidden`); a linha marcada fica amarelinha na tela. **"× Cancelar"** sai da seleção. Funciona junto com o filtro de datas.
- **Testado:** `tsc` ok. Não testado logado (tela exige login).
- **Pendente:** usuário aprovar ("pode subir").

### 2026-12-10 — [empresa] — Data de entrega da Juliana corrigida (dado no banco)
- Com o usuário logado no navegador do app: Juliana Menin Silberschmidt estava com entrega **07/01/1902**; trocada pra **07/01/2027** (data confirmada pelo usuário) na coluna Data entrega do Controle de Contratos, que grava na Fila e no contrato. Conferido em Meus Contratos: "Entrega: 07/01/2027".
- **Acompanhar:** Hilton (entrega 11/12/2026) e Paulo Henrique (17/12/2026) já têm data de entrega → **resolvido**, tirado da lista. Alexandre Bergamo: continua como Entregue → ainda pendente (confirmar que recebeu).
- Nenhum código mudou.

### 2026-12-09 — [casa] — 4 contratos voltados pra Produção em Meus Contratos (dado no banco)
- Com autorização do usuário (logado no navegador do app), cliquei em **Produção →** na Nilce Maria Martins Dos Reis, Geraldo Ribeiro Costa, Beatriz Grance Rinn e Juliana Menin Silberschmidt: estavam em Falta Assinar mas já estavam na Fila. Conferido depois: os 4 em Em Produção (19 na coluna) e cada um aparece uma vez só na Fila (não duplicou).
- Ficou em Falta Assinar só o Jorge Luis Sergio (criado hoje; já está na Fila — ver com a Sofia se já assinou).
- Hernandez e Marco Peruchi já tinham sido movidos pra Entregue por alguém.
- **Pendente:** Juliana está com data de entrega **07/01/1902** em Meus Contratos (erro de digitação) — corrigir.

### 2026-12-09 — [casa] — Setinha ← (voltar pra Falta Assinar) pede confirmação — publicado
- Nilce e Geraldo continuavam em Falta Assinar: a correção do lápis não devolve os que já estavam gravados assim; a Sofia precisa clicar em **Produção →** no cartão.
- Outra causa provável: em Meus Contratos, o cartão de Produção tem a setinha ← colada no botão Entregue, que mandava pra Falta Assinar sem perguntar (toque errado no celular). Agora pergunta "Voltar <cliente> pra Falta Assinar?" (`ContractsList.tsx`).
- Não testado logado (login não funciona no localhost).

### 2026-12-09 — [casa] — Contratos voltando sozinhos pra "Falta Assinar" ao editar — publicado
- Relato (prints do WhatsApp): Hernandez Adm, Marco Cesar Peruchi e Nilce Maria Martin… apareceram em Falta Assinar em Meus Contratos, mas já estão em instalação.
- Causa: contrato sem o campo `status` no banco aparece na coluna Produção (`renderColumn` usa `'producao'` como padrão), mas o lápis ✏️ (editar) abria o formulário com `'pendente'`. O "Status Geral" mostrava "Falta Assinar" e, ao salvar qualquer coisa (valor, data, medida), gravava `pendente`, que cai na coluna Falta Assinar.
- Correção (`ContractsList.tsx`, `openEditModal`): o padrão do formulário agora é `'producao'`, igual à coluna.
- Os 3 que já foram parar lá precisam ser voltados à mão (botão "Produção →" no cartão); o pedido da Fila não é duplicado (só cria se não existir).
- Não testado logado (login não funciona no localhost).

### 2026-12-04 — [casa] — Desenho do guarda-corpo/portão na Tabela de Entregas e no orçamento de guarda-corpo — publicado
- Pedido do usuário (áudios, caso Gustavo Storti): na Tabela de Entregas só tinham as medidas escritas; pra ver o desenho tinha que voltar em Meus Contratos → ficha técnica. E no orçamento de guarda-corpo queria gerar o desenho na hora, quando o cliente muda uma medida.
- **Tabela de Entregas** (`DeliveriesTable.tsx`): na coluna FAB. ADICIONAIS, contrato com guarda-corpo ou portão ganha o botão **📐 Ver desenho**, que abre numa aba nova o mesmo desenho da ficha técnica (um por item: guarda-corpo lado 1/2/3, portão), com lista de cortes e folga das barras. Não sai na impressão.
- **Orçamento "Somente Guarda-Corpo & Portão"** (`GuardrailCalculator.tsx`): botão **📐 Desenho técnico** abre o desenho com as medidas da tela (sem precisar calcular nem salvar). Botões do topo agora quebram linha quando a tela é estreita.
- `generateGuardrailsOnlyPDF` (`productionPdfGenerator.ts`) ganhou o parâmetro `open` (abre em aba nova em vez de baixar); Meus Contratos continua baixando.
- Testado no localhost no orçamento de guarda-corpo (portão + guarda-corpo saem certos). A Tabela de Entregas não deu pra testar (login não funciona no localhost). No guarda-corpo avulso o título sai "PATAMAR 1/2" (numeração do item).

### 2026-12-04 — [casa] — Aumento de 10% no material (chapa, tubos, guarda-corpo/portão) + R$/kg editável no orçamento — publicado
- Pedido do usuário (áudio da Sofia/Paulo): teve aumento de 10% em tudo; o custo estimado da chapa (kg → R$) na Tabela de Entregas e no orçamento e o preço do guarda-corpo/portão (R$ 50/m pré-fixado) sobem 10%.
- Chapa (corte a laser): `STEEL_PRICE_PER_KG` 14,24 → **15,66** e xadrez 15,235 → **16,76** (`freightDimensions.ts`; usado no orçamento/3D, Controle de Contratos e Conferência do Laser). Textos de ajuda em `ContractsList.tsx` e `LaserInvoiceCheck.tsx` ("cobra R$ 15,18/kg").
- Custo do aço por kg 13,80 → **15,18** na Tabela de Entregas (`DeliveriesTable.tsx`, escada e patamares) e na Calculadora de Peso (`WeightCalculator.tsx`).
- Tubos (custo do guarda-corpo/portão por metro linear) R$ 10 → **R$ 11** na Tabela de Entregas e na Fila (`ProductionQueuePage.tsx`).
- Guarda-corpo/portão: preço padrão por metro R$ 50 → **R$ 55** (`CalculatorForm.tsx`, `GuardrailCalculator.tsx`, `GuardrailEditor.tsx`, `Contract.tsx`, `WeightCalculatorPage.tsx`). Guarda-corpo já salvo com preço por metro gravado continua com o valor antigo.
- **Preço do kg editável no orçamento** (áudios da Sofia/Paulo): na caixa "Estimativa preliminar" do visualizador 2D/3D tem o campo **Preço do kg (aço)**, já preenchido com R$ 15,18 (o kg da nota do Jefferson, +10%). Mudando, a Matéria-prima aprox. recalcula e o valor fica salvo no orçamento (`steelPricePerKg` no `inputData`) e vai junto pro contrato; a **Tabela de Entregas** usa esse R$/kg no custo do aço da escada e dos patamares (`steelKgPrice` em `freightDimensions.ts`); contrato sem o campo usa 15,18. Patamar entra na mesma conta (peso do patamar × R$/kg). Testado no localhost (15,18 → 20 → 16,5, fecha e abre de novo e continua); a Tabela de Entregas não deu pra testar (login não funciona no localhost).
- Calculadora: dica da Largura dizia "Padrão: 70cm", agora "Padrão: 60cm".
- Não mexido: Preço/Degrau (já foi pra R$ 515 hoje) e o Preço/Peso Base do patamar (R$ 29/kg) — perguntar se também sobem. `CLAUDE.md` atualizado com os R$/kg novos. `tsc` 0 erros.

### 2026-12-04 — [casa] — Calculadora abre com largura 60 cm e R$ 515 por degrau — publicado
- Pedido do usuário (áudio): os campos que já vêm preenchidos na Calculadora estavam em largura 70 cm e Preço/Degrau R$ 460; agora vêm 60 cm e R$ 515.
- `src/components/CalculatorForm.tsx`: só os valores iniciais de `stairWidth` e `customStepPrice` (continua dando pra trocar no campo).

### 2026-12-02 — [empresa] — Publicado: Conferência do Laser no menu de Contratos
- Usuário falou "pode subir": branch `menu-conferencia` juntado no `main` e publicado. Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado).

### 2026-12-02 — [empresa] — Conferência do Laser no menu de Contratos (branch `menu-conferencia`)
- **Pedido:** a Conferência (orçamento/nota do Jefferson) estava escondida dentro de Compras.
- **O que mudou** (`src/components/Layout.tsx`): item "Conferência do Laser" no menu lateral, seção Contratos, logo abaixo de Controle de Contratos (vai pra `/compras/conferencia`; o card em Compras continua). Ícone novo `check`.
- **Testado local:** item aparece no menu no lugar certo.
- **Pendente:** usuário aprovar ("pode subir").

### 2026-12-02 — [empresa] — Publicado: orçamento do Jefferson na Conferência do Laser
- Usuário falou "pode subir": branch `orcamento-jefferson` juntado no `main` e publicado (detalhes na entrada abaixo). Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado).
- **Pendente:** Sofia testar subindo um orçamento do Jefferson (Compras → Conferência do Laser) e ver o custo mudar no Controle de Contratos.

### 2026-12-02 — [empresa] — Orçamento do Jefferson na Conferência do Laser (branch `orcamento-jefferson`, ainda NÃO publicado)
- **Pedido (áudio da Sofia, transcrito pelo Gemini com autorização do usuário):** subir a imagem do orçamento do Jefferson por cliente, o site guardar, comparar com a conta do site, trocar o custo da escada sozinho e depois conferir o boleto contra o orçamento.
- **O que mudou:**
  - `api/gemini.ts`: `readJeffersonQuote` (campo `quoteBase64`) lê cliente, TOTAL e as chapas da planilha do Jefferson. Testado com os orçamentos do Wagner Fuim (R$ 1.285,10) e Jair José (R$ 1.263,05): leu tudo certo.
  - `src/pages/Purchases/LaserInvoiceCheck.tsx`: parte "1. Orçamento do Jefferson": sobe a imagem, escolhe o cliente (acha pelo nome), mostra peça por peça orçamento × site; se vier mais caro que o site (> R$ 30) fica vermelho e o botão vira "Usar o valor do orçamento mesmo assim". Salvar guarda a imagem no Firebase Storage, o orçamento em `settings/conferencia_jefferson.orcamentos` e `jeffersonQuote` no pedido da Fila. Na parte "2. Nota fiscal", cada escada mostra orçamento × nota, e as parcelas (boletos) são comparadas com a soma dos orçamentos (avisa peças fora das escadas, tipo cantoneira).
  - `src/pages/ProductionQueuePage.tsx`: com `jeffersonQuote.total`, o custo do corte a laser usa esse valor no lugar da estimativa; nos custos aparece "Corte a laser pelo orçamento do Jefferson: R$ X · ver orçamento".
- **Conferido com as notas de exemplo:** NF 19773 (Wagner/Jair) bate com os orçamentos peça por peça; os boletos somam R$ 2.847,75 contra R$ 2.548,15 dos orçamentos por causa de 80 cantoneiras (R$ 300) que não estavam no orçamento.
- **Testado:** `tsc` e build ok; leitura da IA testada direto. Tela não testada logada (Conferência exige login).
- **Pendente:** usuário aprovar ("pode subir"); Sofia testar subindo um orçamento.

### 2026-12-02 — [empresa] — Publicado: etapas de Transportadora no Controle de Contratos
- Usuário falou "pode subir": branch `etapa-coleta` juntado no `main` e publicado ("Soldagem concluída (Transportadora)" e "Coleta transportadora confirmada", detalhes nas duas entradas abaixo). Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado).
- **Pendente:** Sofia conferir o texto do e-mail da Coleta (veio cortado no WhatsApp, completado com o de Concluído).

### 2026-12-02 — [empresa] — Nova etapa "Soldagem concluída — finalização da escada (Transportadora)" (mesmo branch `etapa-coleta`, ainda NÃO publicado)
- **Pedido (Sofia):** versão da "Soldagem concluída" pra quem recebe por transportadora.
- **O que mudou:** `BoardStage` ganhou `'pronta_transp'`; etapa nova (cor âmbar) logo depois da "Soldagem concluída" em `ProductionQueuePage.tsx`, com o e-mail que a Sofia mandou (últimos ajustes pra coleta da transportadora; vamos combinar os detalhes e mandar os vídeos do teste).
- **Testado:** `tsc` ok. Não testado logado.
- **Pendente:** aprovar ("pode subir") junto com a etapa de Coleta.

### 2026-12-02 — [empresa] — Nova etapa "Coleta transportadora confirmada" no Controle de Contratos (branch `etapa-coleta`, ainda NÃO publicado)
- **Pedido (Sofia):** etapa igual à "Instalação confirmada", pra quem recebe por transportadora, com e-mail próprio e a foto dos cuidados.
- **O que mudou:** `src/types.ts` (`BoardStage` ganhou `'coleta'`) e `src/pages/ProductionQueuePage.tsx`: etapa nova (cor índigo) entre "Instalação confirmada" e "Concluído"; ao mover pra ela, pergunta se manda o e-mail: coleta concluída/a caminho + 1. Orientações para instalação (vídeos de teste e passo a passo, profissional qualificado) + 2–5 os mesmos cuidados do e-mail de Concluído + link da imagem `public/cuidados-com-sua-escada.png`.
- **Atenção:** o texto da Sofia veio cortado no WhatsApp ("Ler mais") e o áudio não deu pra ouvir; o fim do item 1 e os itens 2–5 foram completados com o e-mail de Concluído. Conferir com ela.
- **Testado:** `tsc` ok. Não testado logado (tela exige login).
- **Pendente:** usuário conferir o texto e aprovar ("pode subir").

### 2026-12-02 — [empresa] — Publicado: ângulo dos dois lados no desenho do orçamento
- Usuário falou "pode subir": branch `angulo-dois-lados` juntado no `main` e publicado. Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado).
- **Pendente:** Sofia conferir os dois ângulos no desenho e no PDF do orçamento.

### 2026-12-02 — [empresa] — Ângulo do outro lado no desenho do orçamento (branch `angulo-dois-lados`)
- **Pedido:** mostrar os dois lados do ângulo (ex.: 51° de um lado, 129° do outro).
- **O que mudou** (`src/components/StaircaseVisualizer.tsx`): além do arco vermelho (ângulo com o chão na frente), um arco azul do lado de trás com 180° − ângulo. Normal e espelhada.
- **Testado local:** 19,3 × 24 cm → 38,8° e 141,2° (soma 180°). Não testado logado nem no PDF.
- **Pendente:** usuário aprovar ("pode subir").

### 2026-12-02 — [empresa] — Publicado: ângulo da escada no desenho do orçamento
- Usuário falou "pode subir": branch `angulo-escada` juntado no `main` e publicado (detalhes na entrada abaixo). Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado).
- **Pendente:** Sofia conferir o ângulo no desenho e no PDF do orçamento.

### 2026-12-02 — [empresa] — Ângulo da escada no desenho do orçamento (branch `angulo-escada`)
- **Pedido (Sofia):** mostrar no canto do desenho do orçamento o ângulo da escada, como o transferidor do SketchUp.
- **O que mudou** (`src/components/StaircaseVisualizer.tsx`, vista Lateral 2D): no canto de baixo da escada aparece um arco vermelho com o ângulo (ex.: "63,9°") e uma linha tracejada na inclinação. Conta: ângulo = arco-tangente(altura do degrau ÷ profundidade do degrau). Funciona com a escada normal e espelhada. Como o PDF do orçamento tira foto desse desenho, o ângulo sai no PDF também.
- **Testado local:** desenho renderizado nos dois sentidos, ângulo certo pra 22,5 × 11 cm (63,9°). Não testado logado nem gerando o PDF de verdade.
- **Pendente:** usuário aprovar ("pode subir") pra juntar no `main`.

### 2026-12-02 — [empresa] — Publicado: Pago em digitando + e-mail do cliente no Controle de Contratos
- Usuário falou "pode subir": branch `pago-em-digitar` juntado no `main` e publicado (detalhes nas duas entradas abaixo). Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado); última conferência em 26/11 (reserva): Hilton/Paulo sem data, Bergamo Entregue.
- **Pendente:** Sofia digitar de novo o Pago em dos que ficaram vazios (Felipe Del Rio Jantke, Jorge Luis Sergio e outros) e conferir os e-mails no Controle de Contratos.

### 2026-12-02 — [empresa] — Controle de Contratos: e-mail do cliente não aparecia / não salvava (mesmo branch `pago-em-digitar`)
- **Pergunta do usuário:** o "E-mail (Para alertas)" não está salvando ou não está mostrando.
- **Causas:** (1) o e-mail digitado no Gerar Contrato fica só dentro do contrato (`userData.email`) e nunca ia pro pedido da Fila, então o campo aparecia vazio pra quase todo mundo (só quem teve o e-mail digitado direto ali, como a Juliana, mostrava); (2) o campo usava `defaultValue`, que só lê o valor na 1ª vez: se os dados chegassem depois, ficava vazio; (3) só salvava ao clicar fora (Enter não fazia nada) e erro de salvamento era engolido sem aviso.
- **O que mudou** (`src/pages/ProductionQueuePage.tsx`): o campo mostra o e-mail da Fila, senão o do contrato (`clientEmail` ou `userData.email` do Gerar Contrato); componente `ClientEmailInput` acompanha o valor salvo, salva ao sair do campo ou no Enter e mostra "✓ salvo" ou "erro ao salvar". Salvar grava na Fila e também `clientEmail` no contrato. O e-mail automático de troca de etapa passa a usar esse mesmo e-mail.
- **Testado local:** e-mail que chega depois aparece no campo; Enter salva e mostra "✓ salvo"; falha mostra "erro ao salvar"; `tsc` e build ok. Não testado logado.
- **Atenção:** com isso o aviso de troca de etapa ("Deseja enviar um e-mail...?") vai aparecer pra mais clientes (os que têm e-mail no contrato). Ele sempre pergunta antes de mandar.
- **Acompanhar:** não conferido (navegador do app deslogado).
- **Pendente:** "pode subir" (junto com o Pago em).

### 2026-12-02 — [empresa] — Controle de Contratos: "Pago em" não salvava digitando (branch `pago-em-digitar`, esperando "pode subir")
- **Vídeo da Sofia (02/12):** no Controle de Contratos ela pôs o "Pago em" de alguns clientes e não salvou (no vídeo Beatriz 03/11 e Rogério 30/11 têm data; Felipe Del Rio Jantke e Jorge Luis Sergio ficaram dd/mm/aaaa).
- **Causa:** o campo era preso ao valor salvo e, desde a correção de 26/11, ignora ano < 2000. Digitando pelo teclado, no 1º número do ano o campo manda 0002-12-02 → ignorado → o React volta o campo pro valor salvo (vazio) e apaga o que ela digitou. Só escolhendo no calendário funcionava.
- **Recuperar:** não tem o que recuperar: essas datas nunca chegaram no banco (a função saía antes de salvar) e o sistema não guarda histórico de pagamento em outro lugar. Precisa digitar de novo depois de publicar.
- **O que mudou:** `PaymentDateInput` em `src/pages/ProductionQueuePage.tsx` guarda o que está sendo digitado e só salva com a data completa (ano ≥ 2000); data pela metade volta pra salva ao sair do campo; limpar continua pelo ×.
- **Testado local:** digitando 0 2 1 2 2 0 2 6 no teclado → salva uma vez só 2026-12-02 (antes do ano completo não salva nada); `tsc` e build ok. Não testado logado.
- **Acompanhar:** não conferido (navegador do app deslogado no site).
- **Pendente:** "pode subir"; depois a Sofia digitar de novo o Pago em dos que ficaram vazios.

### 2026-12-01 — [casa] — Ficha de produção da frontal: "furos idênticos ao corpo da escada" e furos em negrito — publicado
- Pedido do usuário (áudio + modelo do Felipe Del Rio Jantke): na fixação frontal, trocar "FUROS NOS DOIS LADOS" por **"FUROS IDÊNTICOS AO CORPO DA ESCADA"** (com marca-texto amarelo), furos em negrito e 2 furos no pisante.
- `src/utils/productionPdfGenerator.ts`: texto novo com fundo amarelo (fonte 11 no vazado pra não encostar no "QUANTIDADE DE DEGRAUS"); nas duas vigas, cada furo virou um par em negrito (o do desenho + outro 8 mm antes, subindo a viga); no pisante liso, 2 furos em negrito perto das abas do U (o vazado já tem furos no desenho). Lateral esquerda/direita não muda.
- Conferido gerando a página da frontal (liso e vazado) fora do site e vendo o PNG; `tsc` 0 erros. O modelo do usuário mostrava "pisada 136mm" (pisante 126), mas ele foi feito antes da regra publicada hoje (frontal = pisada igual ao pisante); mantive 126 — confirmar.

### 2026-12-01 — [casa] — Ficha de produção: pisada da viga na frontal sem os 10 mm a mais — publicado
- Pedido do usuário (áudio + ficha do Felipe Del Rio Jantke): na escada de correr (fixação frontal, furos nos dois lados) o pai dele disse que a pisada da viga é a mesma do pisante. Ficha saía "pisada 130mm" com pisante 120; tem que sair 120.
- `src/utils/productionPdfGenerator.ts`: `displayPisada` = pisante quando `wallFixation === 'frontal'`; nas outras continua pisante + 10 mm.
- `tsc` 0 erros. Não gerei a ficha no site (login não funciona no localhost).

### 2026-12-01 — [casa] — 3D/2D da fixação frontal igual à escada real — publicado
- Vídeos do usuário (escada retrátil de avanço frontal, com rodinha; sem rodinha funciona igual): as duas vigas ficam presas na **frente da laje / parede de cima**; pra fechar, empurra o pé até a parede e a escada fica quase em pé (o topo passa da laje), com os degraus sempre na horizontal. O 3D desenhava a escada dobrando de lado (igual à lateral).
- `StaircaseVisualizer.tsx`: `FrontalStairModel` novo (usado quando `wallFixation === 'frontal'`): vigas e corrimão dos dois lados, degraus horizontais, abre/fecha girando no topo até ~86°, rodinhas se `hasWheels`; parede da frente + laje de cima + 2 chapas de fixação laranja no topo. Lateral continua igual.
- 2D (Lateral): na frontal desenha a parede da frente embaixo da chegada, a chapa de fixação laranja na frente da laje com o texto "Fixação frontal (na frente da laje)" e o contorno da escada fechada em pontilhado; tira o "PAREDE" do fundo.
- Testado no localhost (Calculadora → Fixação Frontal → Visualizador): 2D com as marcações, 3D fechada em pé encostada e aberta inclinada até a laje; `tsc` 0 erros. Se algum PDF usa a imagem do 2D do visualizador, as marcações aparecem nele também (não conferido).

### 2026-12-01 — [casa] — Recibo de visita: PDF de cobrança pra mandar depois — publicado
- Pedido da Sofia: além do recibo/termo que ela imprime antes da visita, poder gerar a **cobrança** pra mandar depois pro cliente (modelo dela: `Cobranca_Visita_Tecnica_Rafael_Revisada.pdf`).
- `src/components/visitas/FormularioReciboPDF.tsx`: botão novo **Gerar Cobrança (enviar depois)** do lado do Gerar PDF do Recibo, usando os mesmos campos. Sai "COBRANÇA DE VISITA TÉCNICA", "Referente ao termo de visita técnica nº" (= nº do recibo), cliente, CPF/CNPJ (se preenchido), endereço, data/horário, texto, caixa VALOR A PAGAR, dados do PIX (CNPJ 28.869.537/0001-01) e data de emissão (hoje).
- Testado no localhost: PDF do Rafael (nº 059, R$ 180) saiu igual ao modelo; endereço numa linha só (o formulário tem um campo só de endereço, sem bairro separado).

### 2026-12-01 — [casa] — Texto da transportadora: valor da nota com o frete — publicado
- Áudio do Paulo: o texto pra transportadora saía só com o valor da escada; o cliente paga o transporte pra gente, então a nota tem que ser escada + frete (ex.: 4.000 + 1.000 = 5.000).
- `freightQuoteText.ts` (`getInvoiceValue`): não desconta mais o frete; "Valor da nota fiscal" = valor da venda com desconto, frete incluído. Vale em Meus Contratos (botão Frete) e na Tabela de Entregas. Regra anotada no `CLAUDE.md`.
- Testado: base 5.000 com frete 1.000 → nota 5.000 (vite-node + assert); `tsc` 0 erros. Textos que já foram editados à mão e salvos (`freightQuoteText`) não mudam: apagar/editar o valor neles. Publicado com o "pode subir". Acompanhar: não reconferido nesta entrada.

### 2026-12-01 — [casa] — Visitas: localizar endereço, ponto de partida e distâncias; Tabela de Entregas: filtro de datas — publicado
- Áudios do Paulo (01/12): (1) a distância das visitas "não funciona"; (2) poder escolher de onde sai (ex.: a instalação do dia) e ver qual visita fica mais perto, ou partir de uma das visitas; (3) na Tabela de Entregas, filtro de datas pra imprimir só um período (opcional, resto fica igual).
- **Causa do (1):** a Nova Visita salvava latitude/longitude do centro de SP (-23,5505 / -46,6333) quando ninguém digitava a coordenada (o ViaCEP só dá o endereço). Todas as visitas ficavam no mesmo ponto e a rota/distância não servia.
- `src/components/visitas/PontoPartida.tsx` (novo): `precisaLocalizar` (coordenada padrão de SP ou endereço mudou), `localizarEndereco` (usa o `/api/geocode` do mapa das entregas) e o painel **Ponto de partida (opcional)**: clientes em produção (usa `deliveryGeo` do contrato ou localiza o endereço), uma das visitas ou outro endereço; lista **Distâncias (linha reta)** de cada visita da partida e da parada anterior, e qual é a mais perto.
- `VisitReceipt.tsx`: depois de salvar uma visita localiza o endereço sozinho; o **Calcular Melhor Rota** localiza as que faltam, salva (campo novo `geoEndereco` em `types.ts`), avisa quais endereços não achou, e se tiver ponto de partida ele entra como 1ª parada (sai da lista no fim). `api/geocode.ts`: tira o "nº" do endereço antes de procurar.
- `DeliveriesTable.tsx`: "Entrega de __ até __" do lado do Imprimir filtra a tabela (e a impressão) pela Data entrega; × limpa. Barra de botões agora quebra linha (não passa da tela).
- Testado: geocode com 3 endereços reais (Sorocaba, sede, fábrica) ok; regra `precisaLocalizar` e distância (sede → fábrica 91 km) com asserts; telas montadas no local; `tsc` 0 erros. Não testado com dados (navegador deslogou; localhost não loga). Visitas antigas que estavam no centro de SP são localizadas no próximo Calcular Melhor Rota. A distância da Tabela de Entregas (mapa/"Perto até") não mexida: precisa de login pra conferir. Publicado com o "pode subir". Pendente: Paulo/Sofia testarem as visitas com endereço de verdade e o filtro de datas. Acompanhar: não reconferido nesta entrada.

### 2026-11-30 — [casa] — Meus Contratos: custo do corte a laser no "Falta Assinar" — publicado
- Áudio da Sofia: quer ver o valor do aço (escada e patamar) já no Falta Assinar, pra conferir com o orçamento do Jefferson antes de mandar pra produção (se mandar antes, cai na Tabela de Entregas sem estar confirmado).
- `ContractsList.tsx`: card do **Falta Assinar** mostra "Corte a laser (Jefferson)": Escada (`estimateLaserCutCost`), Patamar (`calcLandingsWeightKg` × R$ 14,24/kg) e Total — mesma conta do custo no Controle de Contratos. Só aparece se tiver medidas.
- Testado: conta com os dados do Maylon (vite-node + asserts: escada R$ 1.073,03, patamar R$ 358,42); `tsc` ok. Tela não vista (precisa de login). Publicado com o "pode subir". Pendente: Sofia comparar com o orçamento do Jefferson; conta do patamar ainda não calibrada com nota real (ver shortcut em `estimateLaserCutCost`). Acompanhar: não reconferido nesta entrada.

### 2026-11-30 — [casa] — Ficha de produção: fixação frontal com furos nos dois lados — publicado
- Sofia: contrato de avanço frontal + fixação frontal sai com o desenho errado na ficha de produção. Ela só tinha os desenhos com furos na viga esquerda ou direita, e frontal caía em "FUROS LADO ESQUERDO". Usuário confirmou: na escada de avanço frontal os furos vão **nas duas vigas**.
- `productionPdfGenerator.ts` (`drawProductionPage`): com `wallFixation === 'frontal'` o título vira "FUROS NOS DOIS LADOS" (ou "(VAZADO)") e, sobre o desenho "esquerda" (liso ou vazado), desenha os 2 furos também na 2ª viga (291 px à direita, medido nas imagens). `technicalPdfGenerator.ts` agora passa `wallFixation` pra ficha (Meus Contratos/Fila); o Gerar Contrato já passava.
- Vale pra qualquer fixação frontal, não só com rodinha. Testado: ficha gerada (vite-node) com metal e madeira, furos certinhos nas duas vigas; `tsc` ok. Publicado com o "pode subir". Pendente: Sofia conferir uma ficha frontal real; Rogério L Sarmento ainda com patamar articulado (perguntado ao usuário). Acompanhar: não reconferido nesta entrada.

### 2026-11-30 — [casa] — Gerar Contrato: escolher patamar Fixo ou Articulado — publicado
- Sofia: no contrato ela põe patamar fixo e sai "Patamar (ARTICULADO...)" (mesmo erro do Maylon em 26/11).
- Causa: o editor de patamar do **Gerar Contrato** (`Contract.tsx`) não tinha o seletor de tipo; todo patamar adicionado ali (+ Chegada / + Meio) nascia `type: "articulated"` e não dava pra trocar. Pela calculadora o Fixo já chegava certo no contrato (testado local: calculadora → Fixo → Contrato Opção 1 → `fixed`).
- `Contract.tsx`: botões **Tipo de Fixação: Articulado / Fixo** em cada patamar (igual à calculadora), logo abaixo de Posição.
- Testado local: o seletor troca o `type` do patamar nos dois sentidos; `tsc` ok. PDF do contrato não gerado. Contratos já salvos como articulado continuam assim (corrigir pelo lápis → Edição Avançada, como no Maylon, ou gerar de novo). Publicado com o "pode subir". Pendente: Sofia gerar um contrato com patamar Fixo e conferir o PDF. Acompanhar: não reconferido nesta entrada.

### 2026-11-27 — [reserva] — Contrato do Eduardo Simões Pato corrigido (patamar fixo) + Editar não volta mais a data 1 dia — publicado
- Sofia: outro contrato que saiu com patamar retrátil em vez de fixo. PDF assinado (17/11): **Patamar Fixo Rente a Laje 1,20 × 0,80 m**, guarda-corpo em L 80/120 × 70 cm, escada 5.390, patamar 1.754, frete 340, instalação 400, total 7.489,80 (5% pix).
- Conferido no site: igual ao Maylon, só o `type` do patamar estava `articulated`. Valores, medidas e guarda-corpo batiam. Corrigido pelo site (Meus Contratos → lápis → Edição Avançada): `"articulated"` → `"fixed"` em `selectedOption.landings[0]` e `inputData.landings[0]`. Conferido depois de recarregar: fixo nos dois, valores iguais.
- **Efeito colateral achado:** o Salvar desse modal mudou o "Criado em" do Eduardo de 17/11 pra **16/11**. Causa: `ContractsList.tsx` convertia a data do campo com `new Date('AAAA-MM-DD')` (meia-noite UTC = 21h do dia anterior no Brasil), então todo Salvar voltava 1 dia. Corrigido no código: o campo abre com a data no horário local, e se não for mexido o Salvar mantém o `createdAt` original; data mudada vira meio-dia local. `tsc` ok.
- No contrato salvo o guarda-corpo não tinha altura (`guardrailHeight` vazio = 90 cm no PDF gerado pelo site); o assinado diz 70 cm. Corrigido, ver abaixo.
- Publicado com o "pode subir" do usuário. Depois do deploy: "Criado em" do Eduardo voltado pra 17/11 pelo Editar, e conferido que abrir e Salvar sem mexer mantém 17/11 (patamar continua fixo, total 7.489,80). A pedido do usuário ("deixa igual ao do contrato"), altura do guarda-corpo posta em **70 cm** (`guardrailHeight: 70` em `selectedOption.landings[0]` e `inputData.landings[0]`); conferido depois de recarregar: fixo, 120 × 80, L 80/120 × 70, total 7.489,80, criado 17/11. Acompanhar: não reconferido nesta entrada.

### 2026-11-27 — [casa] — Orçamento: "válido por 3 dias" — publicado
- Áudio da Sofia (27/11): pôr no fim dos orçamentos que o orçamento vale por 3 dias (por causa de aumento de preço).
- `ProposalDocument.tsx`: última linha do PDF do orçamento, em negrito, "Orçamento válido por 3 dias a partir da data de emissão." (pula de página se não couber). A data de emissão já sai no topo ("Data:").
- `tsc` ok; PDF não gerado. Publicado com o "pode subir". Pendente: Sofia gerar um orçamento e ver a linha no fim. Acompanhar: não reconferido nesta entrada.

### 2026-11-26 — [casa] — Dashboard: vendidas / a entregar / entregues por mês pelo "Pago em" — publicado
- Pedido (lista da Sofia): sinalizar a data de pagamento, somar 30 dias úteis, aparecer o prazo final, e isso ligado ao resumo de quantas foram vendidas no mês, quantas entregues, e na tabela de produção. O "Pago em" + prazo + Data entrega automática + card "Prazos de Entrega" no Controle de Contratos já tinham sido feitos pelo PC reserva; faltava o resumo do **Dashboard**.
- `src/utils/dashboardStats.ts`: "fechada" conta no mês do **Pago em** (sem ele, criação do contrato, como antes); novo `dueDateOf` (Pago em + `deliveryDays` do contrato, padrão 30 dias úteis, igual ao Controle; sem Pago em usa a Data entrega); novos `dueByMonth` (em produção com prazo final no mês) e `deliveredByMonth` (status entregue, pela Data entrega).
- `src/pages/DashboardPage.tsx`: "Resumo mensal" agora tem 3 colunas por mês: **Vendidas / A entregar / Entregues**, com legenda.
- Testado: conta com contratos de exemplo (vite-node + asserts, incluindo prazo que vira o ano); `tsc` ok. Tela não vista (precisa de login). Publicado com o "pode subir". Pendente: Sofia conferir o Resumo mensal no Dashboard. Acompanhar: não reconferido nesta entrada.

### 2026-11-26 — [casa] — Contrato do Maylon Kelson Hessel corrigido no site (patamar fixo)
- Sofia: o contrato do Maylon (id `1795124290491`, criado 19/11) saiu como patamar retrátil; o certo (PDF assinado, feito à mão) é **Patamar Fixo (com mão francesa)**, 0,60 × 1,00 m, guarda-corpo em L 40/60 × 90.
- Conferido no site: só o `type` do patamar estava errado (`articulated`). Preços (escada 4.800, patamar 1.625, guarda-corpo avulso 1.216, frete 320, instalação 380, total 7.923,95 com 5% pix), medidas, mãos francesas e guarda-corpos batiam com o PDF.
- Corrigido pelo próprio site (Meus Contratos → lápis → Edição Avançada): `"type": "articulated"` → `"fixed"` em `selectedOption.landings[0]` e `inputData.landings[0]`. Conferido depois de salvar: fixo nos dois, valores iguais, status continua Falta Assinar. O salvar do modal também grava `pisante/altura/largura/degraus` e deixa `createdAt` 19/11 à meia-noite (normal desse modal).
- Nenhum código mudou. Pendente: Sofia conferir a ficha de produção do Maylon. Acompanhar: não reconferido nesta entrada.

### 2026-11-26 — [casa] — "Pago em" do Controle de Contratos: dá pra limpar — publicado
- Print do usuário: testando o "Pago em" na Juliana Menin Silberschmidt ficou "09/12/0001", prazo e Data entrega "22/01/1902" (Atrasado 31646 dias út.), e não conseguia deixar em branco.
- Causa: o campo de data salvava a cada tecla (enquanto digita o ano manda `0001-12-09`) e já gravava a Data entrega com o prazo; ao apagar, a Data entrega de 1902 ficava.
- `ProductionQueuePage.tsx` (`handleUpdatePaymentDate`): ignora data com ano < 2000 (só salva data completa ou vazio); limpar o Pago em também limpa a Data entrega quando ela é o prazo calculado; botão "×" do lado do campo pra limpar.
- `tsc` ok; não testado na tela (precisa de login). Publicado com o "pode subir". Pendente: o usuário clicar no "×" da Juliana (limpa o Pago em e a Data entrega 1902 juntos). Acompanhar: não reconferido nesta entrada.

### 2026-11-26 — [reserva] — Os 3 contratos "duplicados" voltaram pra Produção
- Usuário pediu pra excluir Fábio Chalita, Jair José Alves e Carla Polastro (em Falta Assinar) porque "ela já colocou em outro lugar". Conferido logado no site: **não havia cópia** — cada um tinha um contrato só em Meus Contratos e uma linha só no Controle de Contratos (o "outro lugar"). A lixeira apagaria também essas linhas da Fila, então **não foi excluído nada**.
- O usuário clicou em "Produção →" nos três. Conferido: agora estão em **Em Produção** (Falta Assinar ficou com 4), e no Controle de Contratos continuam uma vez cada, na mesma etapa (Carla e Jair em Corte, Fábio em Soldagem concluída). O card "Prazos de Entrega" já aparece no site (0, ninguém tem Pago em ainda).
- Acompanhar (conferido logado): Hilton e Paulo Henrique **ainda sem data** na Tabela de Entregas; Alexandre Bergamo continua em Entregue em Meus Contratos (recebimento não dá pra confirmar pelo site).

### 2026-11-26 — [reserva] — Controle de Contratos: "Pago em" + prazo em dias úteis — publicado
- Áudio da Sofia (26/11): hoje ela usa um site de fora pra contar 30 dias úteis a partir do pagamento do sinal. Quer pôr no nosso site só a data que o cliente pagou e o site mostrar o prazo, e isso servir pra saber quantas escadas fechou e quantas tem que entregar por mês. Vídeo dela mostrando a coluna "Prazo" do Monday.
- **O que mudou** (`src/pages/ProductionQueuePage.tsx`, novo `src/utils/businessDays.ts`): colunas novas **"Pago em"** (data, salva `paymentDate` na fila e no contrato) e **"Prazo (dias úteis)"** = Pago em + `deliveryDays` do contrato (padrão 30), sem sábado, domingo e feriados nacionais (com Sexta-feira Santa). Mostra a data e "Faltam X dias út." / "Vence hoje" / "Atrasado X" (amarelo ≤ 5, vermelho atrasado, verde concluído). Preencher o Pago em também preenche a **Data entrega** se ela estiver vazia (ou ainda for o prazo da data antiga). O filtro Semana/Mês/Personalizado agora conta o pedido como fechado no dia do **Pago em** (sem ele, usa a criação, como antes). Card novo **"Prazos de Entrega"**: quantas escadas vencem no período e quantas ainda não foram concluídas. Filtro "Esta Semana" ganhou fim (domingo a sábado).
- Testado: conta dos dias úteis conferida (26/11/2026 + 30 = 11/01/2027, pulando Natal e Ano Novo; Sexta Santa 2026 = 03/04); `tsc` e build ok. Tela não vista com dados (precisa de login; localhost não loga).
- **Os 3 contratos "duplicados"** (vídeo de 25/11 14:47 = Fábio Chalita, Jair José Alves, Carla Polastro em Falta Assinar): é o mesmo vídeo que casa conferiu — cada um tem um contrato só e o pedido na Fila. **Não excluídos**: a lixeira apaga também o pedido da Fila. Perguntado ao usuário.
- Publicado com o "pode subir" do usuário. Pendente: Sofia testar o Pago em; decidir se Carnaval/Corpus Christi contam como feriado. Acompanhar: não conferido (navegador do app deslogado).

### 2026-11-26 — [reserva] — Contrato da escada com rodinhas: "Escada de avanço frontal" — publicado
- Print da Sofia de novo (contrato com Fixação FRONTAL e rodinhas saindo "Escada articulada lateral"). O print era de um PDF gerado antes da correção de casa (25/11), mas o usuário pediu outro texto: agora o item 1.1 do contrato sai **"Escada de avanço frontal em aço carbono..."** (`contractGenerator.ts`, `objText`). Sem rodinha continua "Escada articulada lateral".
- O orçamento (`src/utils.ts`, `descriptionTitle`) continua "Escada articulada com rodinhas em aço carbono" — não mexido, perguntar ao usuário se troca também.
- Testado: `tsc --noEmit` ok. PDF não gerado nesta máquina. Contratos já baixados antes não mudam: precisa gerar de novo.
- Publicado com o "pode subir" do usuário. Pendente: gerar de novo o contrato da Sofia e conferir o PDF. Acompanhar: não reconferido nesta entrada.

### 2026-11-25 — [casa] — Contrato da escada com rodinhas: "Escada articulada com rodinhas" — publicado
- Print da Sofia: Avanço Frontal / Rodinha com fixação frontal saía no contrato "1.1 Escada articulada lateral em aço carbono...". Agora sai "Escada articulada com rodinhas em aço carbono...", igual ao orçamento (`contractGenerator.ts`, `objText`). Sem rodinha continua "articulada lateral". Publicado com o "pode subir".
- Vídeo da Sofia (Meus Contratos): Fabio Chalita, Jair José Alves e Carla Polastro estavam em "Falta Assinar" mas ontem estavam em Produção. Conferido no site: **não são cópias**, cada um tem um contrato só (`c1QDAMNW0PohZywDKGnz`, `1792001412244`, `1791537832742`) com `status: falta_assinar`, e os pedidos na Fila continuam (Carla e Jair em Corte, Fábio em Pronta). Só o botão "← Voltar" do card muda pra Falta Assinar; provável clique sem querer. O Claude não pôde mudar o status no banco (bloqueado); usuário vai clicar em "Produção →" nos três (não cria pedido novo porque já existe). **Não usar a lixeira** nesses cards: ela apaga também o pedido da Fila.
- Pendente: usuário passar os três pra Produção. Acompanhar: não reconferido nesta entrada.

### 2026-11-25 — [reserva] — PC reserva configurado
- Notebook Dell Inspiron 7348 (`DESKTOP-AE1KSDD`) cadastrado como **PC reserva**: regra das máquinas e tabela "📍 Estado atual" do `CLAUDE.md` atualizadas (etiqueta `[reserva]` no Diário).
- Instalados Node 22 e Git; repositório clonado em `C:\Users\gagui\Downloads\calculadora-de-escadas\calculadora-escadas`; `.env` local criado e preenchido pelo usuário (mesmas 6 variáveis das outras máquinas; sem `EMAILJS_*`, que só ficam na Vercel). `npm install` e `npm run build` ok nesta máquina.
- Só documentação, nenhum código mudou. Acompanhar: não conferido (sem login no site nesta sessão).

### 2026-11-25 — [casa] — Escada com rodinhas sem "degraus articulados" — publicado
- Vídeo da Sofia: Avanço Frontal / Rodinha com fixação frontal saía no orçamento "Com 12 degraus articulados com dimensões...". Degrau de escada com rodinha não é articulado.
- Agora sai "Com 12 degraus com dimensões..." no orçamento (`src/utils.ts`, `degrausLabel`) e no contrato (`contractGenerator.ts`, `stepsText`). Escada articulada normal e fixa não mudaram.
- Publicado com o "pode subir" do usuário. Pendente: conferir um orçamento com rodinha no site. Acompanhar: não reconferido nesta entrada.

### 2026-11-25 — [casa] — Instalação em local de fácil ou difícil acesso — publicado
- Pedido em áudio (Sofia, 24/11): poder dizer no orçamento que o valor da instalação é pra local de difícil acesso (ex.: prédio no 11º andar, R$ 700), e isso aparecer no contrato e na Tabela de Entregas pro pai dela.
- Campo novo `inputData.installationHardAccess` (`types.ts`). **Calculadora** (`ProposalOptions.tsx`): seletor "Local da instalação: Fácil/Difícil acesso" embaixo do valor da instalação (`Calculator.tsx` passa `setInputData`; o efeito de logística agora só roda quando a logística muda, pra trocar o acesso não zerar o frete). **Orçamento** (`ProposalDocument.tsx`): "Instalação (Local de difícil acesso)" e aviso vermelho "O valor da instalação já considera um local de difícil acesso". **Gerar Contrato** (`Contract.tsx`): o mesmo seletor embaixo da instalação (vem marcado do orçamento). **Contrato** (`contractGenerator.ts`): "Instalação R$ X (Valor para local de difícil acesso)". **Tabela de Entregas**: "⚠ LOCAL DE DIFÍCIL ACESSO" no topo da coluna Atenção.
- Testado local: calculadora → difícil acesso → Contrato Opção 1 veio com "Difícil acesso"; PDF do contrato (vite-node) sai "Valor para local de difícil acesso". PDF do orçamento e Tabela de Entregas não vistos (Tabela precisa de login).
- `npm install` rodado nesta máquina (leaflet do mapa); lockfile não mudou no commit.
- Publicado com o "pode subir" do usuário. Pendente: conferir no site o PDF do orçamento e o aviso na Tabela de Entregas. Acompanhar: não reconferido nesta entrada (empresa conferiu em 23/11).

### 2026-11-24 — [empresa] — Publicado: raio editável das entregas
- Usuário falou "pode subir": branch `raio-entregas` juntado no `main` e publicado (detalhes na entrada abaixo). Branch apagado.
- **Acompanhar:** não conferido (navegador do app deslogado); última conferência em 23/11.
- **Pendente:** usuário testar no site o campo "Perto até __ km" e o mapa.

### 2026-11-24 — [empresa] — Raio das entregas editável de verdade (branch `raio-entregas`, esperando "pode subir")
- **Problema:** usuário achou que 40 km pega gente demais e não conseguia mudar o raio: apagando o número do campo ele voltava sozinho pra 40.
- **O que mudou:** campo novo `src/components/RadiusInput.tsx` (dá pra apagar e digitar, aceita vírgula), usado no mapa e também na **própria Tabela de Entregas** ("Perto até __ km", do lado do botão Mapa). Na coluna Localização, quando não tem ninguém perto, aparece em cinza "Nenhuma entrega até X km", "Endereço não achado no mapa" ou "Localizando no mapa..."; embaixo do título aparece "Localizando os endereços no mapa... N/T" enquanto busca.
- **Testado local:** campo apagado e digitado 15 → raio 15; build ok. Não testado logado.
- **Onde:** `src/components/RadiusInput.tsx` (novo), `src/components/DeliveriesMap.tsx`, `src/pages/DeliveriesTable.tsx`. **Está no branch `raio-entregas`, não no `main`.**
- **Acompanhar:** não conferido (navegador do app deslogado no site); última conferência em 23/11.
- **Pendente:** "pode subir".

### 2026-11-24 — [empresa] — Publicado: mapa das entregas
- Usuário falou "pode subir": branch `mapa-entregas` juntado no `main` e publicado (deploy da Vercel ok). Branch apagado. Detalhes nas duas entradas abaixo.
- **Acompanhar:** não conferido agora (usuário sem conseguir logar); última conferência em 23/11.
- **Pendente:** usuário abrir a Tabela de Entregas logado e testar o mapa e os avisos "📍 Até 40 km". Ele relatou que **não está conseguindo fazer login** — ver o motivo se continuar.

### 2026-11-24 — [empresa] — Mapa das entregas: estados, rua e aviso na tabela (branch `mapa-entregas`, esperando "pode subir")
- **O que mudou:** o mapa agora mostra a **divisa dos estados** com a sigla (malha oficial do IBGE) e tem o botão **Ver a rua**, que aproxima até a rua da entrega escolhida. Na **própria Tabela de Entregas**, a coluna Localização mostra um aviso amarelo "📍 Até 40 km: Fulano (16 km), ..." quando tem outra entrega dentro do raio; clicando, abre o mapa já nela. O raio é o mesmo do mapa (editável, fica salvo no navegador).
- **Localização mais precisa:** a busca usa também o número da casa (rua + número pelo CEP). As entregas já localizadas antes são buscadas de novo uma vez (o número entrou na chave do endereço). A busca roda sozinha com a tabela aberta, uma entrega por vez.
- **Testado local:** mapa com entregas de teste (São Paulo × Osasco 16 km dentro de 40; Guarujá e Curitiba fora), divisa e siglas dos estados, zoom na rua com o ponto vermelho; `tsc` e build ok. Aviso da tabela não deu pra ver local (login não funciona em localhost).
- **Onde:** `src/utils/deliveryGeo.ts` (novo: tipos, distância, raio, busca das coordenadas), `src/components/DeliveriesMap.tsx`, `src/pages/DeliveriesTable.tsx`, `api/_geo.ts`, `api/geocode.ts`. **Está no branch `mapa-entregas`, não no `main`.**
- **Acompanhar:** conferido em 23/11 (Hilton/Paulo sem data, Bergamo Entregue); sem mudança no código deles.
- **Pendente:** "pode subir"; depois abrir a Tabela logado no site e ver os avisos.

### 2026-11-24 — [empresa] — Mapa das entregas com raio (branch `mapa-entregas`, esperando "pode subir")
- **O que mudou:** botão **Mapa** na Tabela de Entregas abre um mapa (Leaflet + OpenStreetMap, grátis) com um ponto por entrega da tabela. Clicando numa entrega (no mapa ou na lista ao lado) aparece o círculo do raio e a lista das entregas dentro dele, com a distância em linha reta. Raio editável, padrão **40 km** (lembrado no navegador, `localStorage` `entregas_raio_km`). Mapa travado na América do Sul (abre no Brasil, zoom mínimo 4). Entrega sem endereço ou não achada aparece em "Fora do mapa".
- **Coordenadas:** nova função `api/geocode.ts` (exige login): tenta pelo CEP (ViaCEP → OpenStreetMap), depois pelo endereço escrito, por último cidade/UF. Salva no contrato em `deliveryGeo` `{lat, lng, key, label}`; `key` = CEP + endereço usados, se mudar busca de novo. Busca uma por vez (o serviço pede calma), só as que faltam. A busca por CEP saiu do `api/gemini.ts` pra `api/_geo.ts` (usada pelo frete e pelo mapa, sem mudar o frete).
- **Testado local:** CEPs de Guarujá, Camaçari e Goiânia acharam; endereço escrito sem CEP cai na cidade. Mapa com 4 entregas de teste: Osasco × São Paulo 26 km (dentro de 40), Guarujá 78 km (entra com 100). Não testado logado (login não funciona em localhost) — a busca de coordenadas pelo site só vai ser testada depois de publicar. `npm run build` ok (o mapa é baixado só quando abre).
- **Onde:** `src/components/DeliveriesMap.tsx` (novo), `src/pages/DeliveriesTable.tsx`, `api/geocode.ts` (novo), `api/_geo.ts` (novo), `api/gemini.ts`, `package.json` (`leaflet`, `@types/leaflet`). **Está no branch `mapa-entregas`, não no `main`.**
- **Pendente:** "pode subir"; depois abrir o mapa logado no site (primeira vez demora uns segundos por entrega pra localizar).

### 2026-11-23 — [empresa] — Publicado: frontal sem amortecedor
- Usuário falou "pode subir": branch `frontal-sem-amortecedor` juntado no `main` e publicado (detalhes na entrada abaixo). Branch apagado.
- **Pendente:** fazer um orçamento e um contrato com Fixação Frontal no site pra conferir.

### 2026-11-23 — [empresa] — Escada com fixação frontal não leva amortecedor (branch `frontal-sem-amortecedor`, esperando "pode subir")
- **O que mudou:** escolhendo "Fixação Frontal", o campo Amortecedores fica 0 e travado ("Frontal não leva") na Calculadora e no Gerar Contrato; o texto do orçamento (`generateProposalDescription` em `src/utils.ts`) e o PDF do contrato (`contractGenerator.ts`) não escrevem "com X amortecedores de alívio" quando é frontal (também reconhece `stairGeometry` "Fixação Frontal"). O orçamento também não escreve mais "com 0 amortecedores".
- **Bug corrigido junto:** no Gerar Contrato, 0 amortecedores virava 4 ao salvar (`parseFloat(dampers) || 4`) e ao carregar (`|| "4"`); agora 0 fica 0.
- **Testado local:** texto do orçamento e PDF do contrato com frontal (sem amortecedor) e parede esquerda (com 4); na Calculadora o campo vai pra 0 travado ao clicar Frontal e destrava ao voltar pra parede (fica 0 até digitar).
- **Onde:** `src/components/CalculatorForm.tsx`, `src/pages/Contract.tsx`, `src/utils.ts`, `src/utils/contractGenerator.ts`. **Está no branch `frontal-sem-amortecedor`, não no `main`.**
- **Acompanhar:** conferido hoje mais cedo (Hilton/Paulo sem data, Bergamo Entregue).
- **Pendente:** "pode subir"; depois juntar no `main`.

### 2026-11-23 — [empresa] — Conferência dos itens de Acompanhar (site logado)
- **Beatriz Grance Rinn:** resolvido — Meus Contratos mostra "Em Produção" e a Fila "Contrato assinado e pagamento inicial feito" (50% PIX). Saiu da lista.
- **Hilton e Paulo Henrique:** CPF do destinatário já aparece no texto da transportadora (resolvido). Data de entrega na Tabela de Entregas ainda vazia ("Selecionar Data") — ainda pendente.
- **Alexandre Bergamo:** continua Entregue em Meus Contratos e Concluído na Fila (100% pago); recebimento não dá pra confirmar pelo site — ainda pendente.
- **Onde:** `CLAUDE.md` (Acompanhar). Nada mudou no código.

### 2026-11-23 — [empresa] — Pendências: testes novos de casa passados pro CLAUDE.md
- **O que mudou:** os pendentes que a máquina de casa deixou só no Diário em 19/11 foram pra lista de Pendências: imprimir a Tabela de Entregas pelo celular, testar Entregue/Concluído sincronizado nas 3 telas, decidir se voltar de Entregue pra Produção em Meus Contratos reabre a fila, contratos antigos com barra lateral.
- **Também:** o `.claude/launch.json` local (não versionado) foi apagado pra receber o de casa (faz a mesma coisa: `npm run dev`, porta 5173).
- **Acompanhar:** não deu pra conferir — o navegador do app está deslogado ("Acesso Restrito"). Última conferência (casa, 17/11): Beatriz, Hilton/Paulo e Bergamo ainda pendentes.
- **Onde:** `CLAUDE.md`.
- **Pendente:** nada novo além da lista.

### 2026-11-19 — [casa] — Entregue ↔ Concluído ligado entre as telas — publicado
- Pedido da Sofia: mudar a etapa num lugar tem que mudar nos outros (Controle de Contratos, Meus Contratos e Tabela de Entregas).
- Antes: a Tabela de Entregas lê `contracts.status == 'producao'`, o Controle de Contratos lê `production_queue.boardStage`/`status`, e uma tela não mexia na outra.
- Agora: no **Controle de Contratos** (`ProductionQueuePage.tsx`, `moveItem`), mover pra Concluído grava `contracts.status = 'entregue'` no contrato ligado (`contractId`), e ele sai da Tabela; tirar de Concluído volta o contrato pra `producao` se ele estava entregue. Na **Tabela de Entregas** (`DeliveriesTable.tsx`), "Entregue ✓" também põe a fila em `boardStage: 'concluido'` / `status: 'completed'` (liga por `contractId` e, na fila antiga sem `contractId`, pelo nome, igual à coluna de status). Em **Meus Contratos** (`ContractsList.tsx`), mover pra Entregue também conclui a fila.
- Não testado com dados (mexeria em contratos reais); tipos ok. Mover em Meus Contratos de Entregue de volta pra Produção não reabre a fila (decidir se precisa).
- Publicado com o "pode subir" do usuário. Pendente: testar com um contrato que já foi entregue de verdade. Acompanhar: não reconferido nesta entrada (casa conferiu em 17/11: ainda pendentes).

### 2026-11-19 — [casa] — "Sem corrimão" no orçamento e no contrato — publicado
- Pedido da Sofia: desmarcando "A escada possui corrimão?" (`hasCorrimao`), o texto continuava "com corrimão de 80cm".
- `src/utils.ts` (`generateProposalDescription`, orçamento): com `hasCorrimao === false` sai "e sem corrimão". `src/utils/contractGenerator.ts` (objeto do contrato): "com corrimão de 80cm" era fixo; agora sai "e sem corrimão" ou "com corrimão de {handrailHeight || 80}cm" (antes ignorava a altura escolhida).
- Testado local (vite-node): orçamento com e sem corrimão e PDF do contrato sem corrimão.
- Publicado com o "pode subir" do usuário. Acompanhar: não reconferido nesta entrada (casa conferiu em 17/11: ainda pendentes).

### 2026-11-19 — [casa] — Guarda-corpo do patamar numa linha só, com comprimento — publicado
- Pedido da Sofia: patamar com guarda-corpo reto 70 × 90 saía "Guarda-Corpo Lateral" + "Guarda-Corpo com 90cm de altura" (parecia dois e sem comprimento).
- `ProposalDocument.tsx` (orçamento) e `contractGenerator.ts` (contrato): quando o patamar tem guarda-corpo cadastrado, não sai mais a linha "Lateral/Frontal"; o reto sai "Guarda-Corpo de 70cm de comprimento x 90cm de altura" (sem comprimento, continua "com 90cm de altura"). L/U continuam iguais.
- Testado gerando o PDF do contrato local (vite-node) com patamar + guarda-corpo reto 70 × 90.
- Publicado com o "pode subir" do usuário. Acompanhar: não reconferido nesta entrada (casa conferiu em 17/11: ainda pendentes).

### 2026-11-19 — [casa] — Barra lateral: nome "Barra Lateral de Fixação" e valor separado da escada — publicado
- Pedido da Sofia (WhatsApp): o orçamento/contrato dizia "Escada com Barra Lateral - R$ 498" (parecia duas coisas) e o valor não somava no total.
- Causa: o total da opção já vem com a barra somada. No Gerar Contrato vindo do orçamento (`src/pages/Contract.tsx`), o "Valor Escada" ficava com os 498 dentro e a caixinha da barra ficava desmarcada. Além disso, o "aplicar correção" do pisante (`handleApplyCorrection` em `ProposalOptions.tsx`) recalculava o preço sem barra e sem avulsos, e o total base mandado pro formulário do cliente ignorava a barra quando tinha preço manual.
- Correção: o contrato separa a barra do Valor Escada e marca a caixinha com o valor do orçamento (também no carregamento de contrato salvo sem `finalStairPrice`); a correção do pisante só troca o preço dos degraus; o total base usa o `totalPrice` da opção. Texto agora é "Barra Lateral de Fixação" no orçamento (`ProposalDocument.tsx`) e no contrato (`contractGenerator.ts`).
- Testado local: calculadora com preço manual 460 × 11 + barra 498 + instalação 310 → Contrato Opção 1 mostrou Valor Escada R$ 5.060, barra R$ 498 marcada, total R$ 5.868. Criado `.claude/launch.json` (preview "dev").
- O vídeo do guarda-corpo em L que a Sofia mandou de novo é o mesmo de 17/11 (já corrigido).
- Publicado com o "pode subir" do usuário. Pendente: contratos já salvos antes disso que tinham barra continuam com o valor antigo. Acompanhar: não reconferido nesta entrada (casa conferiu em 17/11: ainda pendentes).

### 2026-11-19 — [casa] — Impressão da Tabela de Entregas mais apertada + escolha da orientação — publicado
- Pedido: no celular saíam só 2 contratos por folha, com muito espaço sobrando. Causas: a `.editable-cell` tinha `min-height: 40px` e padding também na impressão; o texto da transportadora e as colunas de fabricação (mono) saíam grandes; e o navegador pulava pra próxima folha quando o cliente não cabia inteiro.
- `src/pages/DeliveriesTable.tsx`, `@media print`: sem altura mínima nem padding na célula editável, textos longos em 9px, linhas podem continuar na folha seguinte (`break-inside: auto`), margem 8 mm. Simulado no site: as linhas ficaram de 30% a 40% mais baixas. Novo seletor **Folha deitada / Folha em pé** ao lado do Imprimir (lembrado no navegador, `localStorage` `entregas_orientacao`); em pé, no celular, imprime com largura 1000 em vez de 1400.
- Publicado com o "pode subir" do usuário. Pendente: testar imprimindo pelo celular. Acompanhar: não reconferido nesta entrada (casa conferiu em 17/11: ainda pendentes).

### 2026-11-19 — [casa] — Impressão da Tabela de Entregas pelo celular — publicado
- Pedido em áudio: imprimir a tabela pelo celular saía manchado/diferente do PC. Causa: o "Imprimir" usa o `window.print()` do navegador, que no celular monta a página na largura da tela (375 px). Aí a tabela fica espremida, cada cliente ocupa quase uma página e as colunas da direita somem. Além disso, o fundo cinza da `.of-plate` (estilo Oficina) saía impresso, porque a regra `html .of-plate` ganhava do `print:bg-white` e a página força `print-color-adjust: exact`.
- `src/pages/DeliveriesTable.tsx`: no celular o `handlePrint` troca a meta viewport pra `width=1400` antes de imprimir e volta no `afterprint`; no `@media print` a `.of-plate` fica branca e sem sombra. Simulado no navegador do app: em 1400 px cabem todas as colunas, com fundo branco.
- Publicado com o "pode subir" do usuário. Pendente: testar imprimindo pelo celular de verdade (Android e iPhone tratam o `afterprint` diferente; se a página ficar pequena depois de imprimir, é só recarregar). Acompanhar: não reconferido nesta entrada (casa conferiu em 17/11: ainda pendentes).

### 2026-11-18 — [empresa] — Publicado: cláusula 2.2 só com transportadora
- Usuário falou "pode subir": branch `clausula-2-2` juntado no `main` e publicado (detalhes na entrada abaixo). Branch apagado.
- **Pendente:** gerar de novo o contrato do Gustavo Storti; conferir um contrato novo com entrega nossa e um de transportadora.

### 2026-11-18 — [empresa] — Cláusula 2.2 só com transportadora (branch `clausula-2-2`, esperando "pode subir") + pendências
- **Contrato (`src/utils/contractGenerator.ts`):** pedido da Sofia — a cláusula "2.2 Entregar o objeto ... no prazo estabelecido na transportadora acordada pelas partes" agora só sai quando a Forma de Entrega é Transportadora (aí continua 2.2 + 2.2.1). Sem transportadora sai só "2.2 O objeto deverá ser entregue conforme as características descritas..." (o antigo 2.2.1 vira 2.2). Tirado o ". ." duplicado no fim. O cálculo de `isTransportadora` subiu pra antes da cláusula 2. Testado gerando o PDF local nos dois modos. **Está no branch `clausula-2-2`**, não no `main`.
- **Vídeo do Gustavo Storti:** é o caso do guarda-corpo em L que só mostrava 85 cm; o PDF do vídeo foi gerado antes da correção da máquina de casa (17/11). Testado local com guarda-corpo avulso em L 85 + 150: sai "Guarda-Corpo em L, composto por dois lados" com os dois lados. Falta só gerar de novo o contrato dele.
- **Pendências:** tirada a do `admins` (usuário cadastrou a 3ª conta: UID `On3F4M6baVb01C8g0fcceZtYJS62`). As 80 cantoneiras da NF 19773 do Jefferson eram de outro pedido: nada a fazer.
- **Acompanhar:** Beatriz, Hilton/Paulo Henrique e Bergamo — não reconferidos nesta entrada (casa conferiu em 17/11: ainda pendentes).
- **Pendente:** "pode subir" do branch `clausula-2-2`; depois juntar no `main`.

### 2026-11-17 — [casa] — Contrato: guarda-corpo avulso em L/U com todos os lados — publicado
- Pedido em vídeo (contrato do Gustavo Storti): orçamento saía "Guarda-corpo em L, composto por dois lados: 85 cm / 150 cm", mas o PDF do contrato só mostrava o 1º lado (85 cm).
- `src/utils/contractGenerator.ts` (lista de acessórios avulsos): com `guardrailFormat` L ou U agora escreve "Guarda-Corpo em L, composto por dois lados - Valor" e uma linha por lado. Formato normal continua igual.
- Publicado com o "pode subir" do usuário. Pendente: gerar de novo o contrato do Gustavo pra conferir. Acompanhar: igual à entrada da Conferência do Laser (mesmo dia).

### 2026-11-17 — [casa] — Conferência do Corte a Laser (nota do Jefferson) — publicado
- Nova tela **Compras → Conferência do Laser** (`/compras/conferencia`, `src/pages/Purchases/LaserInvoiceCheck.tsx`): sobe o PDF/foto da nota da Cia do Ferro (empresa do Jefferson), a IA lê (`readLaserInvoice` em `api/gemini.ts`, chamada com `invoiceBase64`), liga cada cliente da nota ao contrato pelo nome ("ESCADAS WAGNER FUIM / JAIR JOSÉ" → separa no "/") e cada peça à escada pela medida (`src/utils/laserInvoice.ts`). Mostra nota × conta do site por peça (vermelho acima de R$ 30), peça sem dono (ex.: cantoneiras), parcelas (= boletos) e salva em `settings/conferencia_jefferson` (lista de boletos a vencer e R$/kg de cada nota).
- Lógica descoberta: nº do boleto = nº da nota + parcela + total de parcelas (2008612 = NF 20086, 1 de 2). Jefferson cobra R$ 13,80/kg sobre um peso ~3,2% acima do teórico = R$ 14,24 no teórico.
- Conta mudada (`laserCutPieces` em `freightDimensions.ts`): degrau de **madeira** agora conta chapa de 3 mm (nota do Wagner); metal liso continua 2,65. Isso sobe o custo das escadas de madeira no Controle de Contratos quando publicar.
- Testado: conta bate com notas de Wagner, Jair e Cristiano (até R$ 5 por peça) e os 3 orçamentos antigos; IA leu as 2 notas certinho (rodando local com a chave do `.env`). Tela não testada logada (login não funciona em localhost).
- Publicado com o "pode subir" do usuário e testado no site logado com a NF 19773: IA leu pelo site, ligou Wagner e Jair aos contratos certos, diferença total -R$ 5,79 (Wagner) e -R$ 4,04 (Jair), cantoneiras R$ 300 em "Sem escada". Depois arrumei a lista de contratos (tinha duplicado por estar em `contracts` e `production_queue`; agora sem repetição e em ordem alfabética). Nada foi salvo em `settings/conferencia_jefferson` no teste.
- Acompanhar: Beatriz ainda pendente (Fila em "Contrato assinado"); Hilton e Paulo ainda sem data de entrega; Bergamo segue Concluído (recebimento não dá pra confirmar pelo site).
- Pendente: perguntar pro Jefferson das 80 cantoneiras L 60×25×150 (R$ 300) da NF 19773, que não estavam nos orçamentos.

### 2026-11-17 — [casa] — Conta do custo da escada igual à do Jefferson (corte a laser)
- **O que mudou:** o custo de matéria-prima da escada (Controle de Contratos → "Custos Base Calculadora" e o painel de estimativa do 3D) agora usa a regra do Jefferson: retângulo de cada chapa × espessura × 7,85 × **R$ 14,24/kg** (xadrez R$ 15,235/kg). Viga = (hipotenusa × degraus + 9 cm) × (linha azul + 12,9 cm), 3 mm; degrau = (pisante + 6) × largura, **2,65 mm** no metal e 3 mm na xadrez. Patamar continua pelo peso, agora a R$ 14,24/kg (antes R$ 13,80).
- **Por quê:** comparando com 3 orçamentos reais do Jefferson, a conta antiga errava até R$ 104 (Paulo +77,62, Hilton −16,10, Nilce +104,27). A nova erra Paulo −7,02, Hilton +1,66, Nilce +5,18.
- **Onde:** `src/utils/freightDimensions.ts` (`estimateLaserCutCost`, `STEEL_PRICE_PER_KG = 14.24`), `src/pages/ProductionQueuePage.tsx`. A Calculadora de Peso (`WeightCalculator.tsx`) continua com R$ 13,80 próprio.
- **Pendente:** usuário aprovou subir ("pode subir"). Calibrado com só 3 orçamentos, nenhum com patamar ou madeira: conferir com mais orçamentos. Tela de conferência Jefferson/boleto em Compras: esperando o usuário mandar um boleto de exemplo.
- **Acompanhar:** Hilton e Paulo Henrique continuam sem data de entrega na Tabela de Entregas (ainda pendente). Beatriz e Bergamo não conferidos hoje.

### 2026-11-16 — [empresa] — Aviso "conta não liberada no banco"
- **O que mudou:** quando alguém entra com e-mail autorizado mas sem documento na coleção `admins`, aparece no topo de todas as páginas um aviso amarelo com o e-mail da conta, o UID e botão "Copiar UID", explicando onde cadastrar (Firestore → Dados → `admins` → Adicionar documento). Detecta tentando ler 1 contrato e vendo se o Firestore responde `permission-denied`. Usuário aprovou subir ("pode colocar").
- **Por quê:** a Tabela de Entregas aparecia vazia numa conta e não dava pra saber qual conta faltava (o site não consegue ler a lista de usuários nem a coleção `admins`).
- **Onde:** `src/components/AdminAccessBanner.tsx` (novo), `src/components/Layout.tsx`.
- **Pendente:** usuário entrar com a conta que fica vazia, copiar o UID do aviso e criar o documento em `admins`.

### 2026-11-16 — [empresa] — Tabela de Entregas vazia em outra conta (diagnóstico)
- **Causa:** as regras do Firestore só liberam quem tem documento com o próprio UID na coleção `admins`. Lá só tem 2 documentos (um é gaguisilva15, `WSqKvTSG3HaelRBsFEsiaO1sGfD3`), mas `api/_auth.ts` autoriza 3 e-mails (zilinskidistribuidora, somarcilioz, gaguisilva15). A conta sem documento entra no site mas o banco devolve vazio (a Tabela de Entregas não mostra erro, só fica sem nada). Com a conta gaguisilva15 a tabela aparece completa (conferido).
- **Onde:** nada mudou no código; pendência nova no `CLAUDE.md`.
- **Pendente:** usuário criar o documento em `admins` com o UID da conta que está vazia.

### 2026-11-16 — [empresa] — Publicado: branch `melhorias-frete-email` juntado no `main` + regras do Firebase publicadas
- Usuário publicou as regras no Firebase (aba **Segurança** do Firestore, no console novo). Conferido no site logado: sumiram os erros "Missing or insufficient permissions" de `saved_quotes` e "Error fetching settings" de Compras. A seção "Orçamentos" da Fila continua com 0 porque a coleção `saved_quotes` está vazia (a tela Orçamentos Salvos guarda no próprio aparelho).
- Usuário mandou prosseguir: o branch abaixo foi juntado no `main` e publicado.
- **Testado no site depois do deploy:** perguntas "Como a escada chega na transportadora?" / "Quem paga o frete?" aparecem no Gerar Contrato ao escolher Transportadora. `/api/gemini` logado: Campinas→Itu 70,7 km / pedágio R$ 16,60 (3 s); Campinas→Goiânia 818,2 km / R$ 52,60 (2 s). Em produção a ferramenta Maps respondeu (a cota estourada era da chave do `.env` local); o plano B pelo OSRM fica pra quando ela falhar.
- **Acompanhar:** Beatriz, Hilton/Paulo Henrique e Bergamo — não reconferidos nesta entrada (ainda pendentes na conferência de hoje).
- **Pendente:** usuário testar as perguntas num contrato real de transportadora e o envio de e-mail da Fila.

### 2026-11-16 — [empresa] — Frete por IA mais confiável, perguntas de transportadora, e-mail e vite.config
- **vite.config.ts recriado:** só serve pra rodar no computador (`npm run dev` / preview "dev" do `.claude/launch.json`). Em modo dev define `process.env` como `{}` (senão a página fica branca); no build da Vercel não muda nada (conferido com `vite build`).
- **Perguntas de transportadora na página Gerar Contrato:** quando a Forma de Entrega é "Transportadora", aparecem "Como a escada chega na transportadora?" (padrão: nós levamos até a base / ou a transportadora busca na fábrica) e "Quem paga o frete?" (padrão: Zilinski-remetente / ou cliente-destinatário). Gravado em `inputData.logistics.freightPickup` / `freightPayer`; o texto da transportadora (`buildFreightQuoteText`) usa a resposta e, sem resposta, sai igual a antes. Usado no Contrato, Meus Contratos e Tabela de Entregas.
- **Frete por IA (`api/gemini.ts`):** causa da falha intermitente achada — a ferramenta Google Maps do Gemini responde **429 (cota excedida)**. Agora: (1) Gemini + Maps com tempo limite de 15 s, sem repetir se for cota; (2) se falhar, distância real pelo OSRM (CEP → ViaCEP → coordenadas no OpenStreetMap; CEP geral de cidade vai direto no OpenStreetMap) e só o pedágio estimado pelo Gemini (se o pedágio falhar, volta 0); (3) último recurso: estimativa só pela IA. Testado local com a chave do `.env`: Campinas→Itu 70,2 km; Campinas→São Paulo 109 km, pedágio R$ 13,90. O modelo `gemini-2.5-flash-lite` não está disponível pra essa chave (404), por isso não é usado.
- **E-mail (`api/email.ts`):** resposta do cliente agora vai pra comercialzilinski@gmail.com (antes o `reply_to` era o próprio cliente); aceita `EMAILJS_PRIVATE_KEY` opcional na Vercel; se o EmailJS recusar envio de servidor, a mensagem de erro diz qual opção ligar no painel do EmailJS. Envio real não testado (mandaria e-mail pra cliente).
- **Regras do Firebase:** o usuário já pegou o texto completo das regras (bate com o `firestore.rules`); falta colar e publicar no console.
- **Acompanhar:** Beatriz, Hilton/Paulo Henrique e Bergamo — não reconferido nesta entrada (conferido hoje mais cedo, ainda pendentes).
- **Onde:** `vite.config.ts` (novo), `api/gemini.ts`, `api/email.ts`, `src/utils/freightQuoteText.ts`, `src/pages/Contract.tsx`, `src/pages/ContractsList.tsx`, `src/pages/DeliveriesTable.tsx`.
- **Pendente:** "pode subir"; depois testar no site o frete por IA e as perguntas novas num contrato de transportadora. A conta do tubo do guarda-corpo ficou pra outro dia (usuário pediu).

### 2026-11-16 — [empresa] — Testes no site logado + regras do Firebase documentadas
- **Testado (site em produção, logado):** buscador de Meus Contratos ok (acha sem acento, por cidade e em maiúscula). Visual de Meus Contratos, Controle de Contratos e Compras ok. "Calcular melhor rota" (`/api/calcular-rota-diaria`) responde 200 usando OSRM (Google/Mapbox não configurados); a primeira e a última visita da lista ficam fixas (`source=first&destination=last`), só as do meio são reordenadas. Frete por IA (`/api/gemini`): pela tela deu 500 uma vez (~20 s, as duas tentativas falharam); chamado de novo direto respondeu 200 (98 km, R$ 22,40) — falha intermitente. Chave da IA do `.env` local funciona com `gemini-2.5-flash`. E-mail da Fila não testado (manda e-mail real).
- **Achado:** as regras publicadas no Firebase bloqueiam `saved_quotes` e `settings` (console: "Missing or insufficient permissions"). O `firestore.rules` do repositório já libera as duas; falta publicar. Criado `docs/REGRAS-FIREBASE.md` com explicação, passo a passo e prompt pra IA do Firebase.
- **Acompanhar:** Beatriz, Hilton/Paulo Henrique e Bergamo — conferidos hoje mais cedo, ainda pendentes.
- **Onde:** `docs/REGRAS-FIREBASE.md` (novo), `CLAUDE.md`. Nenhum código do site mudou.
- **Pendente:** usuário publicar as regras; se o frete por IA continuar falhando, ver os logs da função na Vercel (precisa login na Vercel).

### 2026-11-16 — [empresa] — Pendências reorganizadas
- **O que mudou:** a lista de Pendências do `CLAUDE.md` foi dividida em grupos. **🏠 Só na máquina de casa:** revogar o token antigo do GitHub (o Claude de casa deve lembrar até ser feito). **👀 Acompanhar:** Beatriz, Hilton/Paulo Henrique e Bergamo — quem resolve é o cliente; a cada entrada nova do Diário, conferir no site e anotar se resolveu (regra 5 atualizada). Saíram: contrato da Andréia (usuário conferiu, sai com 13 degraus) e peso do Marco Peruchi (pesos dos outros testes já batem). 3D: usuário vai conferir se já está parecido.
- **Acompanhar (conferido hoje no site):** Beatriz, Hilton/Paulo Henrique e Bergamo — ainda pendentes.
- **Onde:** `CLAUDE.md`.
- **Pendente:** nada novo.

### 2026-11-16 — [empresa] — Conferência dos contratos no site (só leitura)
- **O que foi visto (logado, Meus Contratos + Fila + Tabela de Entregas):** Chalita R$ 7.463,25, 11 degraus + patamar retrátil, corte a laser — ok, sem duplicata. Maria Helena R$ 7.251,35, 13 degraus, corte a laser, entrega 04/12 — ok, sem duplicata. Bergamo R$ 7.215,25, Entregue/Concluído, 100% pago — ok, sem duplicata. Hilton cadastrado (R$ 7.258,00, 14 degraus). Paulo Henrique aparece normal na Fila. Carla Polastro com 10 degraus (igual ao contrato salvo). Willian Alves Melgaço aparece 2x, mas são pedidos diferentes (R$ 2.055,30 em soldagem e R$ 5.595,50 concluído).
- **Fora do lugar:** Beatriz Grance Rinn "Falta assinar" em Meus Contratos × "Contrato assinado" na Fila; Hilton e Paulo Henrique sem data de entrega e sem CPF do destinatário no texto da transportadora.
- **Onde:** nada alterado no código nem no banco; só `CLAUDE.md` (pendências).
- **Pendente:** itens novos nas Pendências do usuário. Andréia continua sem conferir o PDF.

### 2026-11-11 — [casa] — Nova página Dashboard (/dashboard)
- **O que mudou:** página "Dashboard" no menu (abaixo de Calculadoras): escadas fechadas por mês com resumo mensal (igual ao gráfico manual que a equipe fazia), faturamento por mês, cartões do ano (fechadas, faturamento, ticket médio, em produção agora, falta assinar), material do pisante e seletor de ano. "Fechado" = status `producao` ou `entregue`, contado pelo mês do `createdAt` (aceita Timestamp, ISO e dd/mm/aaaa). Gráficos feitos com divs, sem biblioteca nova. Contas em `src/utils/dashboardStats.ts` (testadas com dados de exemplo).
- **Onde:** `src/pages/DashboardPage.tsx`, `src/utils/dashboardStats.ts`, `src/App.tsx`, `src/components/Layout.tsx`.
- **Pendente:** comparar com os números manuais da equipe (2026: Fev 10, Mar 13, Abr 2, Mai 13, Jun 11, Jul 17, Ago 8, Set 10, Out 14, Nov 4). Contratos cujo status voltou pra "falta assinar" ou foram apagados não contam.

### 2026-11-11 — [casa] — Contrato: um botão só, "Salvar e Gerar PDF"
- **O que mudou:** a pedido do usuário, "Salvar na Timeline" e "Gerar Contrato PDF" viraram um botão só, **"Salvar e Gerar PDF"** (na edição: "Salvar Alterações e Gerar PDF"): gera o PDF e grava no banco. Depois de salvo, clicar de novo só gera o PDF (não duplica). Saiu a pergunta "Salvar agora?" da entrada anterior. A validação agora é a do PDF (nome + endereço completo).
- **Onde:** `src/pages/Contract.tsx`.
- **Pendente:** cadastrar o contrato do Hilton (preencher pela tela; o CPF o usuário digita).

### 2026-11-11 — [casa] — Contrato: "Gerar PDF" agora pergunta se quer salvar
- **O que mudou:** a tela Gerar Contrato tem dois botões separados — "Gerar PDF" (só baixa) e "Salvar na Timeline" (grava no banco). O contrato do Hilton José Pereira Cardim (11/11) foi só baixado e não apareceu em Meus Contratos. Agora, depois de gerar o PDF, se o contrato ainda não foi salvo nessa tela, aparece "O PDF foi gerado, mas o contrato ainda NÃO está salvo no sistema. Salvar agora?" (na edição: "as alterações ainda NÃO foram salvas").
- **Onde:** `src/pages/Contract.tsx` (`handleGeneratePDF`, estado `contractSaved`).
- **Pendente:** cadastrar o contrato do Hilton no sistema (dados no PDF que o usuário mandou).

### 2026-11-09 — [casa] — Oficina: placas também em Recibo de Pagamento, Calculadora de Peso e Recibo de Instalação
- **O que mudou:** os painéis principais dessas telas viraram placas de aço (`of-plate`) e o título da Calculadora de Peso ficou em estêncil. Os 3 cartões coloridos da Calculadora de Peso (Degraus/Patamares/Vigas, com faixa colorida em cima) ficaram como estão, só com canto reto. Usuário aprovou o estilo.
- **Onde:** `src/pages/CustomPaymentReceipt.tsx`, `src/components/WeightCalculator.tsx`, `src/pages/WeightCalculatorPage.tsx`, `src/pages/InstallationReceipt.tsx` (só a linha da placa no commit; a retirada de CPFs continua sem commit).
- **Pendente:** nada.

### 2026-11-09 — [casa] — Estilo Oficina espalhado pelo site
- **O que mudou:** `PageTitle` (13 páginas) em estêncil com faixa zebrada embaixo (`.of-title`); menu lateral com faixa zebrada no topo, "ZILINSKI" e títulos de grupo em estêncil, item ativo preto com letra dourada; **canto reto em todo o site** (`:is(main, aside) :is(.rounded…)` no `index.html`), menos o que tem `.keep-round` (cartões metálicos de Meus Contratos); 28 painéis brancos com sombra viraram placas de aço parafusadas (`of-plate`) em Calculadora, Contrato, Transportadoras, Entregas, Fila, Orçamentos Salvos, Compras (5 telas) e Visitas. `.of-plate` agora tem prioridade sobre o `bg-white` do Tailwind (`html .of-plate`).
- **Onde:** `index.html`, `src/components/PageTitle.tsx`, `src/components/Layout.tsx`, `src/pages/*`, `src/pages/Purchases/*`, `src/components/visitas/*`.
- **Pendente:** telas com caixas em outro formato (Recibo Pagamento, Calculadora de Peso, Recibo Instalação) estão com canto reto mas sem parafuso; Recibo Instalação ficou de fora (tem a mudança de CPFs não commitada no arquivo). Usuário conferir as telas logado.

### 2026-11-09 — [casa] — Estilo "Oficina" começou pela Calculadora + site branco por padrão
- **O que mudou:** novas classes globais em `index.html`: `.of-stencil` (fonte Saira Stencil One, caixa alta), `.of-zebra` (faixa preta e amarela de obra) e `.of-plate` (placa de aço: canto reto, chapa cinza, 4 parafusos nos cantos feitos com `radial-gradient`; versão escura incluída). Aplicado na Central de Calculadoras: faixa zebrada + título em estêncil, painéis "Medidas" e "Opções Calculadas" como placas, botão "Calcular Opções" em estêncil com borda preta, cartão de opção com canto reto. **Tema claro virou o padrão**: o `Layout` usa a chave `theme_v2` (quem tinha escuro salvo começa no branco; o botão sol/lua continua).
- **Onde:** `index.html`, `src/components/Layout.tsx`, `src/pages/Calculator.tsx`, `src/components/CalculatorForm.tsx`, `src/components/ProposalOptions.tsx`.
- **Pendente:** usuário aprovar a Calculadora; depois espalhar as classes `of-*` pras outras telas (Contrato, Meus Contratos — mantendo os cartões metálicos —, Fila, Entregas, Visitas, Compras) e pro menu lateral.

### 2026-11-09 — [casa] — 3D volta à cara antiga; viga da parede com zigue-zague só em cima
- **O que mudou:** a pedido do usuário, o 3D saiu do estilo planta azul e voltou ao visual anterior (aço preto, parede cinza, fundo claro) — `StaircaseVisualizer.tsx` restaurado da versão 4a336c3. A viga da parede continua sendo a chapa cortada, agora com **zigue-zague só em cima** (onde apoia cada degrau) e **reta embaixo**, paralela à inclinação. Os ícones das abas da Calculadora continuam em planta azul.
- **Onde:** `src/components/StaircaseVisualizer.tsx`.
- **Pendente:** usuário conferir no site; perguntar se os ícones azuis também voltam.

### 2026-11-09 — [casa] — 3D: viga da parede em zigue-zague, igual à escada real
- **O que mudou:** com fotos de escadas reais (Instagram @zilinski.escadas + prints do usuário), a viga da parede deixou de ser uma chapa reta e virou a chapa cortada em zigue-zague (um "dente" por degrau, `extrudeGeometry` de um `THREE.Shape`), que aparece encostada na parede com a escada fechada e embaixo dos degraus com ela aberta. Corrimão (3 tubos, poucos postes), degrau de chapa com aba e viga de fora fina já batiam com as fotos.
- **Onde:** `src/components/StaircaseVisualizer.tsx` (`StairModel`).
- **Pendente:** se o usuário mandar fotos de perto, dá pra refinar dobradiça e o pé do corrimão. Pela navegação do app não dá pra pausar vídeos do Instagram; vídeos mandados como arquivo (WhatsApp) funcionam.

### 2026-11-09 — [casa] — Ícones da Calculadora e 3D em estilo "planta azul" (blueprint)
- **O que mudou:** os 4 ícones das abas da Central de Calculadoras ficam num quadrado azul quadriculado com traço branco (aba ativa com borda dourada). O 3D do visualizador ficou como planta: fundo azul `#1d4e89`, todas as peças com o mesmo material (`BlueprintMaterial`: azul translúcido + contorno branco com `Edges` do drei; pisante de madeira um pouco mais claro) e o chão virou quadriculado branco (linha a cada 25cm). Os outros desenhos (2D, guarda-corpo, patamar, PDFs) ficaram como estavam, a pedido do usuário.
- **Contexto:** o usuário escolheu o estilo "Oficina" (faixa zebrada, placas de aço parafusadas, letra de estêncil) pro site num fundo branco, mantendo os cartões metálicos de Meus Contratos; ainda **não aplicado** — só os desenhos azuis por enquanto.
- **Onde:** `src/pages/Calculator.tsx`, `src/components/StaircaseVisualizer.tsx`.
- **Pendente:** deixar o modelo 3D mais parecido com as escadas reais — usuário vai mostrar fotos do Instagram no navegador do app. Confirmar se aplica o estilo Oficina no resto do site.

### 2026-11-09 — [casa] — "Rota no Maps" nos endereços da Tabela de Entregas e da Tabela de Visitas
- **O que mudou:** embaixo de cada endereço aparece "📍 Rota no Maps", que abre o Google Maps já traçando a rota até o cliente (`google.com/maps/dir/?api=1&destination=<endereço>`; no celular abre o app). Usa o endereço escrito, não as coordenadas (que nas visitas costumam estar no padrão do centro de SP). Não aparece na impressão da Tabela de Entregas. Pedido por áudio.
- **Onde:** `src/pages/DeliveriesTable.tsx`, `src/components/visitas/TabelaVisitasRow.tsx`.
- **Pendente:** o áudio também cita uma tarefa do Mercado Livre/estoque que a Sofia ia passar — ainda não chegou.

### 2026-11-06 — [casa] — Orçamento: "Dados p/ frete" já sai com nome, CPF e endereço
- **O que mudou:** o formulário "Dados do Cliente" do orçamento (`UserDataForm`) repassa o que foi digitado (nome, CPF/CNPJ, rua, número, bairro, cidade, UF, CEP) pro botão "Dados p/ frete", que antes saía com "FALTA INFORMAÇÃO" nesses campos. CEP: usa o do formulário ou, se vazio, o "CEP de Destino" do frete. Pedido por vídeo. Testado no navegador.
- **Onde:** `src/components/ProposalOptions.tsx`.
- **Pendente:** nada.

### 2026-11-04 — [casa] — Degraus contados errado com guarda-corpo avulso, Chapa Xadrez na produção e botão de dados p/ frete
- **O que mudou:**
  1. **Degraus a menos na produção (caso Carla):** desenho de produção (`drawProductionPage`) e Ficha Técnica (`technicalPdfGenerator`, 2 lugares) faziam `degraus = total − landings.length`, contando guarda-corpo/portão **avulsos** como patamar. Contrato com escada + guarda-corpo avulso saía com 1 degrau a menos. Agora só patamares de verdade descontam. A Tabela de Entregas passou a mostrar `structureSteps` (degraus da estrutura) antes do total de peças, igual contrato e ficha. Obs.: o contrato salvo da Carla Polastro Fontolan tem 10 degraus (`desiredSteps` 10, opção 1); não achei no código um caminho que transforme 11 em 10 no contrato — se o orçamento era 11, o contrato foi gerado com 10.
  2. **Chapa Xadrez na produção:** o desenho de produção não recebia o material (Chapa Xadrez usa o desenho liso, sem indicação). Agora mostra "PISANTE: CHAPA XADREZ" (ou madeira/metal/chapa vazada) abaixo do lado dos furos, vindo da Ficha Técnica e do botão de folha de produção do Contrato. O contrato já levava "CHAPA XADREZ" (`contractGenerator`, conferido no contrato da Hernandez/Carla que tem `chapa_xadrez`).
  3. **Dados p/ frete:** na Tabela de Entregas, contratos sem transportadora ganharam o botão "Dados p/ frete" (mostra o texto de cotação na hora); no orçamento, cada opção tem "Dados p/ frete" que copia medidas e peso da escada fechada + CEP de destino (mesmo texto da transportadora).
- **Onde:** `src/utils/productionPdfGenerator.ts`, `src/utils/technicalPdfGenerator.ts`, `src/pages/Contract.tsx`, `src/pages/DeliveriesTable.tsx`, `src/components/ProposalOptions.tsx`.
- **Pendente:** usuário decidir se tira PESO/CUSTO AÇO da impressão da Tabela de Entregas (o pedido em texto diz que é proibido, mas antes ele pediu pra deixar como está). O texto de frete leva o peso (transportadora precisa).

### 2026-11-04 — [casa] — Visualizador 2D/3D: estimativa preliminar de peso, material e matéria-prima
- **O que mudou:** nova função `estimatePreliminaryMaterials` em `freightDimensions.ts` (reaproveita `calcFoldedPackage` + `calcLandingsWeightKg`; custo = kg de aço × `STEEL_PRICE_PER_KG` 13,80). O visualizador mostra um quadro "ESTIMATIVA PRELIMINAR (NÃO VAI NO PDF)" com peso total, material (aço carbono 3mm + pisante) e custo aproximado do aço, no 2D e no 3D. O quadro fica fora do `internalCanvasRef` (área exportada) e some durante a exportação, então não entra em nenhum PDF. Também corrigido: o 3D desenhava pisante de madeira mesmo com metal escolhido (default `'madeira'` fixo); agora segue `inputData.treadMaterial`.
- **Onde:** `src/utils/freightDimensions.ts`, `src/components/StaircaseVisualizer.tsx`.
- **Pendente:** usuário decidir se tira peso/material/custo que **já existiam** em outros documentos: Ficha Técnica (peso por degrau e total), impressão da Tabela de Entregas (PESO ESCADA / CUSTO AÇO), contrato e proposta (material do pisante). A Tabela de Entregas usa outra conta de peso (sem dobradiças e corrimão: ex. 114,7 kg vs 140 kg).

### 2026-11-04 — [casa] — Fila: "Corrigir Vínculo" aparecia mesmo com cartão existente
- **O que mudou:** testado logado no site: ao clicar em "Corrigir Vínculo" do Paulo Henrique, a checagem nova respondeu "já tem cartão na fila". Causa: o `updateItems` juntava `[orçamentos, contratos, cartões]` e o filtro de duplicados fica com o primeiro de cada `contractId`, então o contrato "solto" (status Falta assinar) escondia o cartão. Agora os cartões vêm antes dos contratos. Nenhum cartão foi criado no teste.
- **Onde:** `src/pages/ProductionQueuePage.tsx` (`updateItems`).
- **Visto no console do site:** "Error fetching settings" e "Firestore Error [list] on saved_quotes: Missing or insufficient permissions" — as regras publicadas também não liberam listar `saved_quotes` (Orçamentos da Fila e Orçamentos Salvos podem estar vazios por isso).
- **Pendente:** conferir no site que Paulo Henrique e Beatriz aparecem como cartão normal.

### 2026-11-04 — [casa] — Meus Contratos quebrava ao fazer login com a tela aberta (React #310)
- **O que mudou:** os dois `useState` dos filtros (entrega/pagamento) ficavam depois do `if (!user) return "Acesso Restrito"`. Ao logar com a tela aberta, o número de hooks mudava e o React quebrava ("Algo deu errado… Minified React error #310"). Bug antigo (commit 9654bb9, março). Os hooks subiram pra antes do `return`. Conferido: nenhuma outra tela tem hook depois de `if (!user) return`.
- **Onde:** `src/pages/ContractsList.tsx`.
- **Pendente:** nada.

### 2026-11-04 — [casa] — Descoberto: push no `main` = deploy automático no site
- **O que mudou:** conferido o bundle publicado em https://calculadora-de-escadas-jxz3.vercel.app: ele já tem tudo até o commit 23789c2 (cards metálicos, visitas em `contracts/painel_visitas`, "Corrigir Vínculo" novo, visual novo da empresa). Ou seja, a Vercel publica sozinha a cada push no `main` — as entradas antigas que dizem "não subiu pra produção" estavam erradas. `/api/gemini` sem token responde 401 no ar (o `import './_auth.js'` funciona na Vercel). URL do site anotada no `CLAUDE.md` e regra 6 reescrita.
- **Onde:** `CLAUDE.md`.
- **Pendente:** usuário vai logar no site pelo navegador do app pra testar as telas logado.

### 2026-11-04 — [casa] — Fila: "Corrigir Vínculo" usa o sinal do contrato e não duplica
- **O que mudou:** o botão "Corrigir Vínculo" (aparece quando um contrato não tem cartão na `production_queue`, ex.: salvo com "Adicionar à fila" desmarcado) agora usa o `downPayment` salvo no contrato (só divide 50/50 se não houver sinal) e confere antes se já existe cartão com aquele `contractId`, pra não duplicar. Casos vistos: Paulo Henrique, Beatriz Grance Rinn e Geraldo Ribeiro Costa (estão em "Falta assinar"). Usuário disse que não quer o carrossel nos cards de Meus Contratos.
- **Onde:** `src/pages/ProductionQueuePage.tsx` (`fixQueueLink`).
- **Pendente:** depois de subir, clicar em "Corrigir Vínculo" nesses 3 (ou em "Produção →" em Meus Contratos quando assinarem) e conferir os valores no cartão.

### 2026-11-04 — [casa] — Meus Contratos: cards com frente de cartão metálico
- **O que mudou:** a parte de cima de cada card virou uma "frente de cartão de crédito" (inspirada num vídeo que o usuário mandou): degradê metálico **grafite** quando está A Receber e **dourado** quando está Recebido, brilho que passa ao passar o mouse, "ZILINSKI" no canto, um chip, nome do cliente, datas e valor. Etiquetas e botões (Contrato, Ficha, G. Corpo, Recibo, Frete) continuam embaixo, iguais. Editar/Excluir aparecem ao passar o mouse, como antes.
- **Onde:** `src/pages/ContractsList.tsx`.
- **Pendente:** conferir logado no site (precisa subir). Não tem o carrossel do vídeo (cartões trocando de lado), só o visual. Os cards usam cantos arredondados, que o usuário disse não gostar (ver entrada de 30/10).

### 2026-11-04 — [casa] — Contrato: descrição do produto numerada como 1.1
- **O que mudou:** no PDF do contrato, a frase do objeto ("Escada articulada lateral...", "Escada fixa...", guarda-corpo ou adendo) agora começa com "1.1", logo abaixo de "1.Do objeto contratual.". As outras cláusulas já citavam "item 1.1". Pedido por print do WhatsApp.
- **Onde:** `src/utils/contractGenerator.ts`.
- **Pendente:** conferir um contrato gerado no site depois de subir.

### 2026-11-03 — [casa] — Painel de Visitas: salva em `contracts/painel_visitas` (erro de permissão)
- **O que mudou:** o painel dava "Missing or insufficient permissions" porque as regras **publicadas** no Firestore não liberam a coleção `settings` (o `firestore.rules` do repositório libera, mas não é o que está no ar). Em vez de mexer nas regras, as visitas passaram pro documento `contracts/painel_visitas` com `isVisitPanel: true` (mesmo jeito que Compras guarda produtos em `contracts`). Meus Contratos e o Termo de Instalação ignoram esse documento; Tabela de Entregas e Fila já filtram por status. As visitas que ficaram no navegador sobem sozinhas ao abrir o painel.
- **Onde:** `src/pages/VisitReceipt.tsx`, `src/pages/ContractsList.tsx`, `src/pages/InstallationReceipt.tsx`.
- **Pendente:** testar no site logado (precisa subir). Se um dia publicarem a regra de `settings`, dá pra voltar pra lá. A tela de Compras também grava em `settings/production_costs` e deve ter o mesmo erro.

### 2026-11-03 — [casa] — Tabela de Entregas: texto da transportadora só quando é envio por transportadora
- **O que mudou:** a coluna TRANSPORTADORA mostra o texto (e o botão Copiar) só quando o contrato tem `freightMode = 'transportadora'` (mesma regra do PDF do contrato) ou quando o texto já foi editado à mão. Nos outros casos (ex.: instalação feita pelo pai do usuário) aparece só "-". Pedido por áudio.
- **Onde:** `src/pages/DeliveriesTable.tsx`.
- **Pendente:** contratos antigos sem `freightMode` salvo e que eram por transportadora vão aparecer com "-"; nesses casos ainda não há botão pra forçar o texto aparecer. Erro "Missing or insufficient permissions" no Painel de Visitas: as regras **publicadas** no Firestore não liberam a coleção `settings` (o `firestore.rules` do repositório libera) — usuário precisa publicar a regra no console do Firebase.

### 2026-11-02 — [casa] — Correções 1 a 5 da análise (ANALISE.md)
- **O que mudou:**
  1. Saiu o `removeDuplicates()` que rodava ao abrir o site e **apagava** contratos com "Everton"/"Severini" no nome (commit c531384).
  2. Saíram os remendos que forçavam status/valores e **recriavam** os contratos e cartões da fila de Chalita, Maria Helena e Bergamo; `src/data/` (dados fixos desses clientes) foi apagado (49b4d75). Agora esses contratos se comportam como qualquer outro: dá pra apagar e mudar status.
  3. Funções da Vercel exigem login com e-mail autorizado: novo `api/_auth.ts` (valida o token **e** confere a lista), usado por `/api/email`, `/api/gemini` e `/api/calcular-rota-diaria`. O site manda o token. A rota aceita no máximo 27 visitas e só usa Google/Mapbox quando conseguiu ler a cota no Postgres (sem banco → OSRM grátis). A lista de e-mails agora fica só em `api/_auth.ts` (o `AuthProvider` importa de lá). (ccf76a9)
  4. `firebase-admin` removido (não era usado) e `npm audit fix`: 20 → 6 alertas (32bd364).
  5. Apagados 14 arquivos sem uso (Login antigo com admin/admin, Dashboard, Home, ProjectDetails, TabelaVisitasDia, scripts de correção de banco etc.) e o `ErrorBoundary` passou a envolver o app (aa96160).
- **Onde:** `src/App.tsx`, `src/pages/ContractsList.tsx`, `src/pages/ProductionQueuePage.tsx`, `api/*`, `src/components/AuthProvider.tsx`, `src/utils.ts`, `src/pages/VisitReceipt.tsx`, `src/index.tsx`, `package.json`.
- **Conferido:** `tsc` sem erro, build ok, Calculadora/Contratos/Fila/Visitas abrem sem erro no console (local, sem login). A checagem de login das funções foi testada com token ausente e falso (401).
- **Pendente:** (a) depois de subir, testar logado: frete por IA na Calculadora, "Calcular melhor rota" e envio de e-mail na Fila — as funções usam `import './_auth.js'` e não deu pra testar o deploy da Vercel daqui; (b) se a `DATABASE_URL` não estiver configurada na Vercel, a rota passa a usar sempre o OSRM; (c) 6 alertas do npm só saem com versão major (`firebase` por causa do `@grpc/grpc-js`, que só roda no Node, e `react-router` 6→7); (d) conferir no banco que os contratos de Chalita, Maria Helena e Bergamo estão com status/valores certos (o código não corrige mais sozinho). O `TechnicalBudget` **é usado** (o ANALISE.md estava errado nisso) e ficou.

### 2026-11-02 — [casa] — Spec Kit e Taskmaster instalados no projeto
- **O que mudou:** `specify init --here --integration claude` criou `.specify/` (templates, scripts, `memory/constitution.md`) e 10 skills `speckit-*` em `.claude/skills/`. `task-master init` criou `.taskmaster/` (config, templates de PRD), `.mcp.json` (servidor MCP do Taskmaster, chaves só placeholder), `.env.example`, acrescentou um bloco no fim do `CLAUDE.md` (import de `.taskmaster/CLAUDE.md`) e linhas no fim do `.gitignore` (logs, node_modules, .vscode, .idea etc.). Modelos do Taskmaster (main/research/fallback) = `sonnet` via `claude-code`, sem API key paga.
- **Onde:** raiz do repositório. **Ainda não commitado** — usuário pediu pra não commitar.
- **Pendente:** usuário revisar e decidir o commit. A constituição do Spec Kit (`.specify/memory/constitution.md`) ainda é o modelo vazio.

### 2026-11-02 — [casa] — Cartão "Opção" da Calculadora não encavala mais em tela menor
- **O que mudou:** com o menu lateral novo, em telas de ~1024 px o cartão de opção ficava estreito e as medidas se sobrepunham ("Alt/DegrPisanteLargura"); o botão "Baixar Desenhos" quebrava em 4 linhas. A grade de medidas agora segue a largura do cartão (`grid-cols-[repeat(auto-fit,minmax(7rem,1fr))]`) em vez da largura da tela, e os cabeçalhos quebram linha com `flex-wrap`. Conferido no navegador em 1024 px e 1366 px. Só classes CSS, nenhuma função mudou.
- **Onde:** `src/components/ProposalOptions.tsx`.
- **Pendente:** nada. Obs.: pra ver local criei uma config do Vite temporária fora do repo (o `vite.config.ts` continua apagado). No modo claro o título "CENTRAL DE CALCULADORAS" fica branco em fundo cinza (já era assim antes do visual novo).

### 2026-10-29 — [casa] — Guarda-corpo: comprimento certo no orçamento e desenho do PDF
- **O que mudou:** guarda-corpo reto somava os campos ocultos de lado 2 e 3 (6 m saía como 8 m); nova função `getGuardrailItemLengthCm` conta só os lados do formato. No PDF do cliente: "Guarda-corpo de 6,00m de comprimento x 90cm de altura" e "Comprimento Total: X m" (saiu "metros lineares"). Desenho da proposta: espessura dos tubos proporcional (peças longas viravam bloco preto), peças ≥ 2,50 m usam a largura toda e guarda-corpo em L/U desenha todos os lados.
- **Onde:** `src/utils.ts`, `src/utils/productionPdfGenerator.ts`, `GuardrailCalculator`, `ProposalOptions`, `ProposalDocument` (commit 2169146). Já foi pro `main`.
- **Pendente:** revisar a conta do preço dos tubos do guarda-corpo (usuário pediu pra deixar pra depois).

### 2026-10-29 — [casa] — Painel de Visitas salvando no Firestore
- **O que mudou:** as visitas ficavam só no `localStorage` do navegador (nada ia pro banco e cada pessoa via só a sua lista). Agora ficam no documento `settings/painel_visitas` (campo `visitas`), com `onSnapshot` em tempo real e gravação por transação. Visitas antigas do navegador são migradas uma vez ao abrir o painel.
- **Onde:** `src/pages/VisitReceipt.tsx` (commit 246410a). Já foi pro `main`.
- **Pendente:** usuário testar com dois logins diferentes. Quem não está em `admins` não vê a lista (mesma regra dos contratos).

### 2026-10-29 — [casa] — Limpeza de scripts antigos e token do remote
- **O que mudou:** removidos ~160 arquivos soltos da raiz (`patch*.cjs`, `fix*.cjs`, `check*`, `dump*`, logs) e os submódulos vazios de backup; `desktop.ini` no `.gitignore`. A URL do `origin` tinha um token do GitHub e foi trocada pela URL sem token.
- **Onde:** raiz do repositório (commit 0003683).
- **Pendente:** usuário revogar o token antigo no GitHub. `scripts/setup_postgres.cjs` (só na máquina de casa, não versionado) tem a senha do Neon escrita no código.

### 2026-10-30 — [empresa] — ⏳ PARA FAZER DEPOIS: tirar o visual de "quadrados com ponta arredondada"
- **O que o usuário falou:** as telas ainda parecem as antigas, com os quadrados de ponta arredondada, e ele não gosta nem um pouco desse estilo. Quer mudar isso depois.
- **Onde está esse estilo hoje:** `rounded` (408 usos), `rounded-lg` (165), `rounded-xl` (59, alguns criados no commit bafb68b), `rounded-md` (52) em `src/pages` e `src/components`. Os cartões/caixas com borda + fundo + canto arredondado (ex.: caixa de Adendo, cartão de Medidas, cartões de opção da Calculadora, colunas de Meus Contratos) são o que mais dá essa cara.
- **Antes de começar:** perguntar ao usuário que estilo ele quer no lugar (ex.: cantos retos, seções separadas só por linha, sem caixas) e, se der, pedir um print/desenho de referência. Fazer uma tela de exemplo primeiro e só depois espalhar.
- **Não mexer:** `rounded-full` (bolinhas, fotos, ícones), 3D, PDFs.
- **Pendente:** tudo — nada foi alterado ainda.

### 2026-10-30 — [empresa] — Emojis das telas trocados por ícones de linha
- **O que mudou:** novo componente `Icon` (ícones de linha que acompanham o tamanho e a cor do texto). ~120 emojis em botões, títulos e etiquetas viraram ícones (lixeira, lápis, caminhão, setas de direção, impressora etc.). Ficaram de propósito: emojis dentro de listas de seleção (`<option>` não aceita ícone), mensagens de WhatsApp pro cliente, alertas/confirmações, PDFs, 3D, Recibo de Instalação e impressão de pedido. O placeholder da busca de Meus Contratos perdeu o 🔍.
- **Onde:** `src/components/Icon.tsx` (novo) e ~20 arquivos em `src/pages` e `src/components`.
- **Pendente:** conferir as telas que pedem login. Não subiu pra produção.

### 2026-10-30 — [empresa] — Cores padronizadas dentro das páginas
- **O que mudou:** botões de ação sólidos (azul, roxo, rosa, laranja, índigo, verde-água) viraram dourado (`bg-amber-600`); caixas e destaques roxos/rosa viraram dourado claro e os índigo viraram azul claro (guarda-corpo e portão continuam com cores diferentes entre si). Cartões brancos ficaram com canto mais arredondado e sombra leve. Verde (confirmar/pago) e vermelho (apagar/alerta) e as cores de status das colunas continuam iguais. 112 trocas em 16 arquivos, só classes de cor/borda/sombra — nenhuma função mudou.
- **Onde:** `CalculatorForm`, `ProposalOptions`, `Contract`, `ContractsList`, `ProductionQueuePage`, `DeliveriesTable`, `WeightCalculator(Page)`, `Carriers`, `CustomPaymentReceipt`, `SavedQuotes`, `GuardrailCalculator`, `ProductCatalog` e telas de visitas. Fora do padrão de propósito: 3D (`StaircaseVisualizer`), desenhos de guarda-corpo, Recibo de Instalação, impressão de pedido, proposta/orçamento técnico.
- **Pendente:** emojis dentro dos botões ainda existem (~150 linhas); usuário decidir se troca por ícones de linha. Não subiu pra produção.

### 2026-10-30 — [empresa] — Título padrão com ⓘ em todas as páginas
- **O que mudou:** novo componente `PageTitle` (título em caixa alta + ⓘ com explicação da página) aplicado em Gerar Contrato, Meus Contratos, Controle de Contratos, Recibo Pagamento, Visitas, Orçamentos Salvos, Fretes, Tabela de Entregas e nas 5 telas de Compras. Emojis dos títulos saíram. Abas da Central de Visitas no mesmo estilo das abas da Calculadora (ícone de linha + linha dourada + ⓘ). Nenhuma função mudou.
- **Onde:** `src/components/PageTitle.tsx` (novo), `src/pages/*.tsx`, `src/pages/Purchases/*.tsx`.
- **Pendente:** Recibo Instalação ficou com a faixa azul própria (não mexi). Conteúdo interno das páginas (cartões, botões coloridos) ainda no estilo antigo. Não subiu pra produção.

### 2026-10-30 — [empresa] — Visual novo: menu lateral, abas da Calculadora e informativos
- **O que mudou:** menu de cima virou menu lateral (grupos Contratos / Financeiro / Operações, ícones de linha, ⓘ com explicação em cada item; no celular abre pelo botão ☰). Abas da Central de Calculadoras com ícones de linha dourados e linha embaixo da aba ativa, cada uma com ⓘ. Caixa de Adendo de roxo pra dourado. Os ⓘ dos campos do formulário agora usam o mesmo componente `InfoTip` (funciona com toque no celular). Botão de tema ficou só no rodapé do menu. Corrigidos acentos quebrados ("Port�o") na tela de guarda-corpo e nos textos de contrato/aceite de obra de guarda-corpo avulso. Nenhuma função, rota ou cálculo mudou; o link morto "Custos" do menu do celular saiu (a rota não existe).
- **Onde:** `src/components/Layout.tsx`, `src/components/InfoTip.tsx` (novo), `src/pages/Calculator.tsx`, `src/components/CalculatorForm.tsx`, `src/components/GuardrailCalculator.tsx`, `src/utils/contractGenerator.ts`, `src/utils/aceiteObraGenerator.ts`.
- **Pendente:** usuário aprovar o visual; depois aplicar o mesmo padrão nas outras páginas (Meus Contratos, Tabela de Entregas etc.). Não subiu pra produção.

### 2026-10-30 — [empresa] — Criação do CLAUDE.md e deste diário
- **O que mudou:** criados `CLAUDE.md` (regras das duas máquinas, estado atual, pendências, estrutura) e `ATUALIZACOES.md`.
- **Onde:** raiz do repositório.
- **Pendente:** anotar a URL de produção do site no `CLAUDE.md`.

### 2026-10-30 — [empresa] — Buscador em Meus Contratos
- **O que mudou:** campo de busca no topo da página que filtra as 3 colunas por nome, CPF, e-mail, cidade ou endereço (ignora acento e maiúscula).
- **Onde:** `src/pages/ContractsList.tsx` (commit 805a497).
- **Pendente:** usuário testar no site.

### 2026-10-30 — [empresa] — Contrato saía com 0 degraus
- **O que mudou:** ao baixar contrato em Meus Contratos, degraus/altura/pisada/largura/comprimento agora são buscados em qualquer nível do JSON (igual à ficha técnica) e os patamares são descontados quando só existe o total. Caso relatado: Andréia (contrato com 0 degraus, ficha com 13).
- **Onde:** `src/pages/ContractsList.tsx` (`handleDownload`, commit 3ddbceb).
- **Pendente:** conferir o contrato da Andréia no site (não deu pra abrir o banco sem login).

### 2026-10-30 — [empresa] — Medidas de frete da escada fechada + 3D
- **O que mudou:** nova conta única `calcFoldedPackage` (degraus e corrimão "em pé" somam na largura pelo cosseno da inclinação e passam da viga pelo seno; pontas 37 cm; corrimão 80 cm sempre que o contrato tem corrimão; peso com dobradiças e corrimão). 3D redesenhado: viga em chapa, degrau com aba e 4 dobradiças, corrimão com 3 tubos e poucos postes.
- **Onde:** `src/utils/freightDimensions.ts`, `src/utils/technicalPdfGenerator.ts`, `src/components/StaircaseVisualizer.tsx`, `src/pages/Contract.tsx`, `src/pages/ContractsList.tsx` (commit 2623135).
- **Pendente:** fotos de perto pra deixar o 3D idêntico; peso real do Marco Peruchi pra calibrar o peso.

### 2026-10-30 — [empresa] — Texto da transportadora (cotação de frete)
- **O que mudou:** texto de cotação no formato da transportadora; botão "🚚 Frete" em Meus Contratos; na Tabela de Entregas a coluna FRETE (MEDIDAS) virou TRANSPORTADORA com texto editável, aviso "⚠️ FALTA INFORMAÇÃO" e botão Copiar (oculto na impressão). Dados do cliente buscados em todas as origens.
- **Onde:** `src/utils/freightQuoteText.ts`, `src/utils/clientInfo.ts`, `src/pages/DeliveriesTable.tsx`, `src/pages/ContractsList.tsx`, `src/pages/Contract.tsx`, `src/types.ts` (commits 87ad632 a 10abbf8).
- **Pendente:** "Modalidade de coleta" e "Tomador do frete" estão fixos até o usuário explicar como devem ser.

### 2026-10-30 — [empresa] — Limpeza da pasta antiga
- **O que mudou:** apagada a pasta aninhada antiga `calculadora-de-escadas`; o `.env` dela foi movido pra raiz do projeto (não versionado).
- **Onde:** só na máquina da empresa.
- **Pendente:** a máquina de casa precisa ter o próprio `.env` na raiz.
