# Zilinski Escadas — Calculadora / ERP

Sistema interno da Zilinski Escadas: calculadora de escadas, propostas, contratos e fichas técnicas em PDF, fila de produção, tabela de entregas, visitas e compras.

# Regras de trabalho em duas máquinas (OBRIGATÓRIO)

Este projeto é trabalhado por **duas instâncias do Claude Code em máquinas diferentes** (empresa e casa), mais um **PC reserva** usado só quando nenhuma das duas está disponível (as mesmas regras valem pra ele; no Diário, usar a etiqueta `[reserva]`).
A memória de cada Claude fica só na máquina dele. O que as duas compartilham é **este repositório git**.
Por isso estas regras valem em toda sessão:

1. **Antes de qualquer coisa:** `git pull` no `main` e ler a seção **"Diário"** do `ATUALIZACOES.md`, pra saber o que a outra máquina fez.
2. **Toda vez que alterar qualquer coisa** (código, servidor, banco, deploy, `.env`, configuração):
   - adicionar uma entrada **no topo** do Diário em `ATUALIZACOES.md` com: data, máquina, o que mudou, onde mudou e o que ficou pendente;
   - atualizar a seção **"📍 Estado atual"** deste `CLAUDE.md` se algo dela mudou (URLs, servidores, onde fica cada coisa, regras de negócio importantes);
   - fazer commit e `git push` logo em seguida. Nunca deixar alteração parada só numa máquina.
3. **Nunca** colocar senhas, chaves ou tokens em arquivo versionado. Segredo fica só no `.env` (local ou do servidor). Nunca pedir pro usuário colar senha/chave no chat: criar um script/atalho que grave direto no `.env`.
4. Se o `git pull` der conflito, resolver **juntando as duas versões**. Nunca descartar o trabalho da outra máquina.
5. Coisas que o usuário precisa fazer (cadastros, testes, contas externas) vão na lista **"⏳ Pendências do usuário"** abaixo, pra qualquer uma das máquinas lembrar. Os itens de **"👀 Acompanhar"** são conferidos no site a cada entrada nova do Diário.
6. **Todo push no `main` publica sozinho no site** (a Vercel faz o deploy automático). Por isso, mudança que o usuário ainda não aprovou pra produção não vai pro `main`: fica sem commit ou num branch separado até ele falar "pode subir". Se algo quebrar, dá pra voltar o deploy anterior no painel da Vercel (Deployments → Promote/Rollback).
7. Falar com o usuário em português informal (chamar de "mano"). Se tiver dúvida, perguntar.

# 📍 Estado atual

| Item | Onde |
|---|---|
| Repositório | github.com/gabrielhweb/calculadora-de-escadas (branch `main`) |
| Pasta local (empresa) | `C:\Users\sosob\Desktop\Zilinski\calculadora escada` |
| Pasta local (casa) | `C:\Users\Micro\Projetos\calculadora-escadas` |
| Pasta local (reserva) | `C:\Users\gagui\Downloads\calculadora-de-escadas\calculadora-escadas` — notebook Dell Inspiron 7348 (`DESKTOP-AE1KSDD`, i7-5500U, 8 GB RAM, Windows 10), Node 22 + Git. A pasta `calculadora-de-escadas-main` do lado é uma cópia antiga em ZIP: não usar |
| Hospedagem do site | Vercel (`vercel.json` com rewrite SPA; funções em `api/`) — site: **https://calculadora-de-escadas-jxz3.vercel.app** · painel: vercel.com/gabriel-silva-rodrigues-projects/calculadora-de-escadas. Deploy automático a cada push no `main` |
| Banco principal | Firebase Firestore, projeto `gen-lang-client-0064759207` (config em `firebase-applet-config.json`, regras em `firestore.rules`) |
| Coleções principais | `contracts`, `production_queue`, `saved_quotes`, `transportadoras`; visitas em `contracts/painel_visitas` (`isVisitPanel: true`); configurações de Compras em `settings`. Regras publicadas no console ficam na aba **Segurança** do Firestore e batem com `firestore.rules` (16/11/2026) |
| Login | Google (Firebase Auth, popup). Não funciona em `localhost` (domínio não autorizado). Lista de e-mails autorizados em `api/_auth.ts` (usada pelo site e pelas funções da Vercel); o Firestore também exige o uid na coleção `admins` (os 3 e-mails cadastrados em 18/11/2026; conta sem cadastro vê um aviso amarelo com o UID) |
| Funções da Vercel | `api/email`, `api/gemini`, `api/calcular-rota-diaria` exigem `Authorization: Bearer <token do Firebase>` de e-mail autorizado (`requireAuthorizedUser` em `api/_auth.ts`) |
| Banco secundário | Supabase (`src/services/supabaseClient.ts`) e Postgres via `server.js` (`DATABASE_URL`) |
| IA | Gemini (`api/gemini.ts`, `API_KEY`) |
| Segredos | `.env` na raiz (não versionado). Variáveis usadas: `API_KEY`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_KEY`, `EMAILJS_*`, `GOOGLE_MAPS_API_KEY`, `MAPBOX_ACCESS_TOKEN`, `VITE_FIREBASE_API_KEY` |
| Rodar local | `npm run dev` (ou preview "dev" do `.claude/launch.json`), porta 5173. `vite.config.ts` só mexe no modo dev (define `process.env`). Login Google não funciona em localhost |

## Regras de negócio importantes

- **Medidas de frete da escada fechada (prancha):** uma conta só em `src/utils/freightDimensions.ts` (`calcFoldedPackage`), usada na Tabela de Entregas, texto da transportadora, página de contrato, ficha técnica e 3D. Calibrada com escadas reais (Carlos Reginaldo 5,34 × 1,38 m / 140 kg; Marco Peruchi 7,44 × 1,30 m). Corrimão padrão 80 cm.
- **Texto da transportadora:** `src/utils/freightQuoteText.ts`; "Modalidade de coleta" e "Tomador do frete" saem por padrão "levada até a base da transportadora" / "remetente", mas o Gerar Contrato pergunta (campos `logistics.freightPickup` / `freightPayer`); dados do cliente buscados em todas as origens por `src/utils/clientInfo.ts`. "Valor da nota fiscal" = valor da venda com desconto **com o frete incluído** (`getInvoiceValue`; o cliente paga o transporte pra gente). Texto editado fica salvo no campo `freightQuoteText` do contrato; medidas editadas manualmente ficam em `hingesQty`.
- **Custo da escada (corte a laser do Jefferson / Cia do Ferro):** `laserCutPieces` / `estimateLaserCutCost` em `src/utils/freightDimensions.ts`, usado no Controle de Contratos, no 3D e na Conferência do Laser (`/compras/conferencia`, lê a nota pela IA e compara peça por peça; salva em `settings/conferencia_jefferson`). Retângulo de cada chapa × espessura × 7,85 × R$ 15,66/kg (xadrez R$ 16,76; +10% em 04/12/2026, antes 14,24 e 15,235). Custo do aço na Tabela de Entregas = peso × R$/kg do contrato (`steelPricePerKg`, escolhido na caixa "Estimativa preliminar" do orçamento; padrão R$ 15,18 = kg da nota do Jefferson); degrau de metal liso 2,65 mm, xadrez e madeira 3 mm. Calibrado com 3 orçamentos e 3 notas (erro < R$ 10). Nº do boleto = nº da nota + parcela + total de parcelas. **Orçamento do Jefferson** (imagem que ele manda antes de cortar): sobe na Conferência, a IA lê (`readJeffersonQuote` em `api/gemini.ts`), a imagem vai pro Firebase Storage (`orcamentos_jefferson/<id>`), fica salvo em `settings/conferencia_jefferson.orcamentos[id]` e no pedido da Fila (`jeffersonQuote.total`), que passa a ser o custo do corte a laser no Controle de Contratos no lugar da estimativa. Ao subir a nota, os boletos são comparados com a soma dos orçamentos.
- **Cláusula 2.2 do contrato** (`contractGenerator.ts`): o prazo da transportadora só aparece quando a Forma de Entrega é Transportadora; nos outros casos a 2.2 é só "O objeto deverá ser entregue conforme...".
- **Fixação frontal não leva amortecedor:** Calculadora e Gerar Contrato zeram e travam o campo; orçamento (`generateProposalDescription`) e contrato (`contractGenerator.ts`) não escrevem amortecedor quando é frontal.
- **Contrato baixado em Meus Contratos** busca degraus/medidas em qualquer nível do JSON (igual à ficha técnica).
- **Prazo de entrega (Controle de Contratos):** "Pago em" (`paymentDate`, na fila e no contrato) + `deliveryDays` do contrato (padrão 30) em dias úteis = prazo. Conta em `src/utils/businessDays.ts`: sem sábado/domingo e feriados nacionais (Sexta-feira Santa incluída; Carnaval e Corpus Christi não). O filtro de período considera o pedido fechado no dia do Pago em.

# ⏳ Pendências do usuário

## 🏠 Só na máquina de CASA
- [ ] **Revogar no GitHub o token `ghp_...` antigo** que estava na URL do remote. Só dá pra fazer na máquina de casa — o Claude de casa deve lembrar o usuário disso no começo da sessão até ser feito.

## 👀 Acompanhar (quem resolve é o cliente, no controle de contratos dele)
Não cobrar o usuário. **Toda vez que for escrever no Diário**, abrir o site logado (Meus Contratos / Fila / Tabela de Entregas), ver se cada item abaixo já foi resolvido e anotar na entrada do Diário ("resolvido" ou "ainda pendente"). Quando resolvido, tirar daqui.
- [ ] Hilton e Paulo Henrique: sem data de entrega na Tabela de Entregas (o CPF do destinatário já aparece, conferido em 23/11).
- [ ] Alexandre Bergamo: está como Entregue/Concluído — confirmar que já recebeu.

## Testes no site
- [ ] Testar o envio de e-mail da Fila (manda e-mail de verdade pro cliente, por isso não foi testado pelo Claude).
- [ ] Testar o Painel de Visitas com dois logins: visita cadastrada num tem que aparecer no outro.
- [ ] Imprimir a Tabela de Entregas pelo celular (Android/iPhone) e ver se sai com todas as colunas e fundo branco; testar o seletor Folha deitada / em pé.
- [ ] Marcar como Entregue/Concluído um contrato já entregue de verdade e ver se muda nas 3 telas (Controle de Contratos, Meus Contratos e Tabela de Entregas).

## Decisões / informações do usuário
- [ ] Sofia digitar de novo o **Pago em** dos clientes que ficaram vazios no Controle de Contratos (antes de 02/12 só salvava pelo calendário) e conferir se os e-mails dos clientes aparecem.
- [ ] Testar no site o **Mapa** da Tabela de Entregas (divisa dos estados, Ver a rua) e o aviso "📍 Até X km" na coluna Localização (raio no campo "Perto até __ km" do lado do botão Mapa). Usuário relatou em 24/11 que não estava conseguindo logar.
- [ ] Decidir se, em Meus Contratos, voltar um contrato de Entregue pra Produção também deve reabrir ele no Controle de Contratos (hoje não reabre).
- [ ] Contratos salvos antes de 19/11 com barra lateral continuam com o valor antigo: gerar de novo se precisar.
- [ ] Gerar de novo o contrato do Gustavo Storti pra conferir o guarda-corpo em L (o PDF antigo foi gerado antes da correção de 17/11).
- [ ] Testar no site o frete por IA (Calculadora) e as perguntas novas de transportadora no Gerar Contrato ("Como a escada chega na transportadora?" / "Quem paga o frete?").
- [ ] Revisar a conta do preço dos tubos do guarda-corpo (deixado pra depois).
- [ ] Usuário vai conferir se o 3D já está parecido com a escada real (acha que sim); se não, mandar fotos de perto.
- [ ] Ver se o canto reto que a máquina de casa aplicou resolveu os "quadrados com ponta arredondada"; se sim, tirar este item.

# 🧱 Estrutura

```
api/                 Funções serverless da Vercel (gemini, email, rota diária)
public/              Arquivos estáticos
scripts/             Scripts avulsos de manutenção do banco
server.js            Servidor Express/Postgres (uso auxiliar)
src/
  App.tsx, index.tsx Entrada e rotas
  firebase.ts        Inicialização do Firebase
  types.ts           Tipos (SavedContract, CalculatorInput, ProposalOption...)
  components/        Calculadora, propostas, visualizador 2D/3D da escada, guarda-corpo
  pages/             Telas: Calculator, Contract, ContractsList (Meus Contratos),
                     DeliveriesTable (Tabela de Entregas), ProductionQueuePage,
                     Carriers (transportadoras), visitas, compras, recibos
  utils/             Geradores de PDF (contrato, ficha técnica, produção, recibos),
                     frete (freightDimensions, freightQuoteText), clientInfo
  services/          Supabase
```

## Task Master AI Instructions
**Import Task Master's development workflow commands and guidelines, treat as if import is in the main CLAUDE.md file.**
@./.taskmaster/CLAUDE.md
