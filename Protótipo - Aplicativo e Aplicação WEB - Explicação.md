# Protótipo — Automação de Entrada de NFs: aplicativo e aplicação web

Projeto **Automação Totvs** · Cliente: Cook Brasil (gestor financeiro: Vinícius Fernandes) · Documento de 27/11/2026

Este documento explica o protótipo em duas partes separadas: **o aplicativo da unidade** (parte 2) e **a aplicação web do fiscal** (parte 3). Cada parte diz o que é, para quem serve, qual o objetivo, o que faz e o que não faz, e quais são as telas.

> **De onde vêm as informações.** Tudo foi montado a partir dos registros do projeto (`Automação TOTVS - Fluxo, Protótipo e API do RM.md`, `Protótipo - Aplicativo e Aplicação WEB.md` e `Protótipo - Aplicativo e Aplicação WEB - rev3.md`). As telas em si não foram reabertas para escrever este texto. Onde algo é suposição ou está "a validar", está marcado.

---

## 1. Visão geral

### O problema hoje

A Cook Brasil tem cerca de 20 CNPJs divididos em 3 SCPs. Hoje a nota fiscal do fornecedor (NF-e) chega por e-mail ao escritório, é separada por filial à mão e lançada manualmente no Contas a Pagar do TOTVS RM. Duas pessoas lançam de 100 a 150 notas por dia (150 a 200 na virada do mês), cerca de 2 minutos por nota. Depois, quem paga confere o TOTVS à mão contra a pasta do dia.

### A ideia

Quem recebe a carga na unidade lê a nota e o boleto pelo celular. O sistema valida e sugere os campos fiscais. O fiscal só confere e aprova. A integração grava no RM e confere o resultado.

### As duas aplicações, em uma linha cada

| | Aplicativo da unidade | Aplicação web do fiscal |
|---|---|---|
| **O que é** | App Android | Aplicação web (navegador) |
| **Quem usa** | Quem recebe a carga na unidade (agente da unidade) | Equipe de lançamento (Fiscal 1 e Fiscal 2), gestor financeiro (Vinícius) e quem paga (Soninha) |
| **Em que momento** | Na hora em que a carga chega | Depois que a unidade enviou o lançamento |
| **Objetivo** | Capturar a nota e o boleto **na origem**, sem e-mail nem pasta | Conferir, aprovar, tratar as exceções e acompanhar até o pagamento |
| **Entrega** | Um lançamento completo e já validado | Uma nota aprovada, gravada e conferida no RM, pronta para pagar |

### Caminho de uma nota (resumo)

1. O fornecedor emite a NF-e e o boleto contra o CNPJ da unidade e entrega a carga.
2. **App:** a unidade vê a nota esperada, confere a carga, aceita (total, parcial ou recusa) e lê a chave da nota e o boleto, com fotos, e envia.
3. **Sistema:** busca o XML pela chave e valida (duplicidade, nota × boleto × XML, entre outras conferências). O que está certo vai para a fila do fiscal; o que diverge vai para a fila de exceções.
4. **Web:** o fiscal vê a fila, revisa as sugestões de CFOP/CST e aprova.
5. **RM:** a integração cria o movimento. A web mostra a conferência entre a aplicação e o RM.
6. **Pagamento:** a lista por vencimento mostra só as notas já conferidas com o RM.

---

## 2. Aplicativo da unidade (Android)

### 2.1 O que é e para quem serve

É o aplicativo que fica no celular de quem recebe a carga na unidade. Quem trabalha em mais de uma unidade escolhe qual está atendendo, e essa escolha define o **centro de custo** do lançamento.

### 2.2 Objetivo

**Capturar a nota e o boleto no momento da entrega**, com os dados já validados, para que ninguém precise digitalizar, mandar por e-mail, separar por filial ou redigitar. O app substitui a etapa "digitaliza e envia por e-mail" do processo atual.

### 2.3 O que o app faz

- **Mostra as notas esperadas** (emitidas contra a unidade), com alerta de nota que não chegou há mais de 24 h e aviso de cancelamento.
- **Orienta a conferência da carga** com um checklist de recebimento (validade e avarias).
- **Registra a decisão:** aceita, recusa a carga inteira ou recusa só uma parte (quantidade, motivo e fotos).
- **Lê e valida a nota e o boleto:** chave de acesso da NF-e (44 dígitos, com dígito verificador) e linha digitável do boleto, com fotos.
- **Trata mais de um boleto** por nota: as parcelas somam o valor da nota.
- **Bloqueia o envio** se o CNPJ do destinatário não for o da unidade escolhida.
- **Funciona sem internet:** guarda no aparelho e envia ao reconectar.
- **Mostra o histórico** do que foi enviado e as **notificações** (por exemplo, pedido do fiscal para refazer a leitura).

### 2.4 O que o app **não** faz

- Não lança nada no RM.
- Não escolhe CFOP/CST nem aprova a nota: isso é do fiscal.
- Não corrige exceções fiscais. A unidade só é chamada de volta para **refazer a leitura**.
- A data da entrega aparece, mas é **só informativa**: a competência é a data do computador no lançamento.

### 2.5 Telas (15)

| Etapa | Tela | Para que serve |
|---|---|---|
| Entrada | Entrar (`Login`) | Acesso do usuário |
| Entrada | Escolher a unidade (`EscolherUnidade`) | Para quem tem mais de uma unidade; define o centro de custo |
| Início | Lançamentos (`Main`) | Lista dos lançamentos da unidade |
| Recebimento | Notas esperadas (`Esperadas`) | Notas emitidas contra a unidade; alerta de atraso e cancelamento |
| Recebimento | Novo lançamento (`NovoLancamento`) | Checklist de recebimento da carga |
| Captura | Leitura (`Leitura`) | Leitura da nota e do boleto, com fotos |
| Captura | Parcelas (`Parcelas`) | Mais de um boleto na mesma nota |
| Envio | Conferência (`Conferencia`) | Conferir tudo e enviar |
| Recusa | Recusar a carga (`Recusa`) | Recusa total; nada é lançado |
| Recusa | Recusar parte da carga (`RecusaParcial`) | Quantidade, motivo e fotos; segue ao fiscal |
| Exceção | Refazer a leitura (`RefazerLeitura`) | Pedido do fiscal para repetir a leitura |
| Exceção | Sem internet (`SemInternet`) | Guarda no aparelho e envia depois |
| Exceção | Outra unidade (`CnpjOutraUnidade`) | Bloqueia o envio quando a nota é de outra unidade |
| Acompanhamento | Histórico (`Historico`) | O que já foi enviado e em que estado está |
| Acompanhamento | Notificações (`Avisos`) | Avisos para a unidade |

### 2.6 Em aberto no app

- **Aceite manuscrito** na DANFE (foto com assinatura, usuário e horário): a validar com o fiscal.
- **Captura pelo app ou por página de confirmação:** decisão pendente.
- **Aviso de nota que não chegou:** automático ou manual, ainda não definido.
- **Registro da recusa na Sefaz:** a definir com o fiscal.

---

## 3. Aplicação web do fiscal

### 3.1 O que é e para quem serve

É a aplicação de escritório, aberta no navegador. Tem três tipos de usuário (proposta, a confirmar):

- **Fiscal 1 e Fiscal 2** (nomes provisórios): equipe de lançamento, que trabalha com **uma fila única**; quem abre a nota fica com ela.
- **Vinícius:** gestor financeiro; acompanha o compromisso do mês e os indicadores.
- **Soninha:** quem paga no banco; usa a lista por vencimento.

### 3.2 Objetivo

**Tirar do fiscal o trabalho de digitar e deixar só a decisão.** O sistema já traz a nota validada e sugere CFOP/CST; o fiscal confere, resolve as exceções e aprova. Depois a aplicação mostra se o que foi gravado no RM bate com o que foi aprovado, e só então a nota vai para pagamento.

### 3.3 O que a web faz

- **Fila de lançamentos por ordem de chegada** (a mais antiga primeiro), com coluna Fiscal. A ordem por vencimento fica só na lista de pagamento.
- **Conferência e aprovação:** a IA **só sugere CFOP e CST**. Os demais campos seguem regras fixas: tipo de movimento 1.2.02, local de estoque 001, classificação financeira 3.01.013 (Insumos), forma de pagamento Boleto, competência = data do computador no lançamento. O CST está "a definir com o fiscal".
- **Tratamento das exceções**, cada uma com um destino:
  - **Recusa parcial:** o fiscal decide entre A (nota de devolução e novo boleto), B (lança o valor da nota e desconta depois) ou C (lança só o valor aceito).
  - **Valor diverge:** mostra nota × boleto e avisa o fornecedor; a nota fica em espera.
  - **Item novo:** vincula o produto ou pede o cadastro e a nota volta à fila.
  - **Sem XML, tipo a definir, fornecedor sem cadastro:** nova busca ou espera no fiscal.
- **Regras aprendidas:** cada correção do fiscal alimenta as próximas sugestões; o fiscal pode ver e desativar as regras.
- **Aprovação em lote (fase 2):** só para padrões conhecidos e com regra de CST definida.
- **Conferência aplicação × RM**, por parcela (uma parcela por boleto). Se não bate, a nota vai para a exceção e fica bloqueada na lista de pagamento.
- **Lista por vencimento** para quem paga: só notas conferidas com o RM; divergência aberta bloqueia.
- **Acompanhamento:** histórico com linha do tempo, dashboard e relatórios.

### 3.4 O que a web **não** faz

- Não captura a nota na origem (isso é do app).
- Não paga: a Soninha continua pagando no banco; a lista só organiza o que pagar.
- Não define meta de ganho: tempo por nota e acerto das sugestões estão "a medir" (hoje há só o dado de cerca de 2 min por nota).

### 3.5 Telas (15)

| Grupo | Tela | Para que serve |
|---|---|---|
| Visão geral | Dashboard (`WebDashboard`) | Primeiro item do menu; tempo e acerto "a medir", sem meta |
| Fila | Fila de lançamentos (`WebFila`) | Ordem de chegada, com coluna Fiscal |
| Fila | Notas esperadas (`WebEsperadas`) | Notas emitidas contra as unidades |
| Aprovação | Conferência e aprovação (`WebConferencia`) | Revisar sugestões de CFOP/CST e aprovar |
| Aprovação | Aprovação em lote (`WebLote`) | Fase 2 |
| Exceções | Decisão da recusa parcial (`WebRecusaParcial`) | Opções A, B ou C |
| Exceções | Valor diverge (`WebValorDiverge`) | Nota × boleto e aviso ao fornecedor |
| Exceções | Item novo (`WebItemNovo`) | Vínculo de produto |
| Aprendizado | Regras aprendidas (`WebRegras`) | Ver e desativar |
| RM | Conferência aplicação × RM (`WebRM`) | Se não bate, a nota vira exceção |
| Estados | Estados da nota (`WebEstados`) | Tabela única de estados, app × web |
| Pagamento | Lista por vencimento (`WebPagamento`) | Só notas conferidas com o RM |
| Acompanhamento | Histórico e linha do tempo (`WebHistorico`) | Percurso de cada nota |
| Acompanhamento | Relatórios (`WebRelatorios`) | Relatórios |
| Administração | Perfis e acessos (`WebPerfis`) | Proposta, a confirmar |

### 3.6 Em aberto na web

- **Competência na virada do mês:** aprovar em 31/10 e gravar em 01/11 muda a competência.
- **Nota cancelada depois de lançada:** como detectar e tratar (a validar com a TOTVS).
- **Prazo e alerta** para notas em espera; **liberar nota de fiscal parado**.
- **Nota reemitida:** como ligar à original.
- **Fornecedor sem cadastro** e **nota fora da lista de esperadas**.
- **Mínimo de confirmações** para uma regra aprendida valer na fase 2.
- **Selo de vencimento próximo** na fila.
- **Quem cadastra produto novo.**

---

## 4. Como o app e a web se conectam

| Ponto de contato | No app | Na web |
|---|---|---|
| Envio do lançamento | Unidade lê e envia | A nota entra na fila (ou na exceção, se a validação falhar) |
| Unidade × CNPJ | Bloqueia o envio se o CNPJ do destinatário for de outra unidade | Aparece nas validações |
| Refazer a leitura | A unidade recebe o pedido e repete a leitura | O fiscal pede e acompanha |
| Recusa parcial | A unidade registra quantidade, motivo e fotos | O fiscal decide A, B ou C |
| Notas esperadas | Lista por unidade | Lista de todas as unidades |
| Estados da nota | Histórico da unidade | Tabela única de estados, a mesma nos dois |
| Valor e vencimento | Capturados no app | Alimentam a lista por vencimento e o compromisso do mês |

---

## 5. Premissas do protótipo

- Os dados de exemplo são fictícios, **exceto a NF 9.675** (Pão Mineiro, R$ 507,00, entrega em 28/10/2026). A NF 10.220, com divergência de vencimento no RM, é inventada.
- As unidades estão alinhadas entre app e web: as NFs 4.218, 3.992 e 5.104 são do Hospital Regional da Asa Norte nas duas aplicações.
- CFOP de exemplo: 1.101 (usado na conversa de 02/11).
- Identidade visual da Cook Brasil (laranja `#E7720D`, grafite `#232323`, roxo `#30243A`, azul `#002549`; fontes Poppins e Jost).
- Nomes de perfis (Fiscal 1, Fiscal 2) são provisórios.

## 6. O que depende da TOTVS e do fiscal (a validar)

- A API do RM calcula impostos e gera parcelas? Plano B: o fiscal conclui no RM.
- O XML vem da plataforma de assinatura ou do TSS?
- O pagamento pode ser por lote ou remessa?
- A nota entra como movimento 1.2.02 (que gera o título) ou direto no Contas a Pagar?
- Regra de CST; aceite manuscrito; registro da recusa na Sefaz.

## 7. Onde estão os arquivos

- Protótipo (canvas de design): https://claude.ai/artifact/KceQtXgADuRstbqVLkRrCG (privado). Não foi aberto para escrever este texto.
- Fluxo do processo, revisão 3: `Processo_Entrada_NFs_otimizado_3` (HTML, PDF e JSON), documentado em `Protótipo - Aplicativo e Aplicação WEB - rev3.md`.
- Documento sobre a API do TOTVS RM: https://claude.ai/artifact/WpqGWTxcS4WTHhyruzksgc (privado).
