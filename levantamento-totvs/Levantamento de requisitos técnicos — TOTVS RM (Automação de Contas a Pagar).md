# Levantamento de requisitos técnicos — TOTVS RM (Automação de Contas a Pagar)

Nov 5, 2026 · @Jean Pierre Ribeiro

## Contexto e objetivo

Este documento lista o que precisamos confirmar com a TOTVS ou com o parceiro responsável pelo RM antes de construir a automação de entrada de notas fiscais e contas a pagar. A revisão de 05/11/2026 incorpora o fluxo Processo\_Entrada\_NFs\_otimizado\_3 e o protótipo rev3 (app com 15 telas e web do fiscal com 15 telas); as linhas marcadas com Novo ou Atualizado são as que mudaram.

O desenho atual, conforme o fluxo otimizado rev. 3, tem quatro blocos:

1. App Android na unidade: o agente escolhe a unidade (que define o centro de custo), vê as notas esperadas, confere a carga e registra aceite, recusa parcial (quantidade, motivo e fotos) ou recusa total, lendo a chave e o boleto por nota e por boleto. Funciona sem internet e bloqueia nota de outra unidade.
2. Camada do sistema: recebe o lançamento, busca o XML (plataforma de assinatura ou TSS) e valida duplicidade, nota × boleto × XML, soma dos boletos, CNPJ × unidade, fornecedor e vínculo de produto. As exceções vão para uma fila do fiscal, com um destino para cada caso.
3. Aplicação web do fiscal: fila única para dois lançadores. A IA sugere só CFOP/CST; centro de custo, classificação (3.01.013), forma de pagamento (Boleto), local de estoque (001) e competência seguem regras fixas. O fiscal confere e aprova, e na fase 2 aprova em lote.
4. Integração com o RM por API: cria o movimento com uma parcela por boleto e confere aplicação × RM por parcela. Só nota conferida entra na lista por vencimento para pagamento, e a nota paga fecha o ciclo. Os acertos e erros dessa conferência alimentam as regras aprendidas.

**O que já sabemos**

- Ambiente: a janela do RM indica TOTVS Cloud, acessada por GraphOn GO-Global. A versão e a release do RM ainda não foram confirmadas.
- Volume: 100 a 150 notas por dia (150 a 200 na virada do mês), 20 CNPJs divididos em 3 SCPs, 2 pessoas lançando, cerca de 2 minutos por nota.
- Fluxo atual: Compras → Recebimento de materiais → inclusão de movimento por XML, buscando pela chave de acesso, sem ordem de compra. Tipo de movimento observado: 1.2.02 (NF de Compra de Material c/ Aplicação Direta).
- Novo: regras vigentes (reunião de 29/10): competência = data do computador no lançamento; classificação 3.01.013, forma de pagamento Boleto e local de estoque 001 fixos; só o tipo 1.2.02 está pronto; CST ainda a definir com o fiscal.

**Prioridade das perguntas**

- **Bloqueante:** sem a resposta o desenho não se sustenta.
- **Importante:** muda escopo, prazo ou custo.
- **Desejável:** melhora a solução, mas não impede o início.

Cada tabela pode receber uma coluna de resposta e de responsável na reunião.

## 1. Ambiente e versão do RM

A versão exata e quem opera o ambiente decidem quais APIs existem e quem pode liberá-las.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 1.1 | Versão e release exatas do RM (ex.: 12.1.xx) e último patch aplicado | Web Services, DataServer e APIs REST mudam entre releases | Bloqueante |
| 1.2 | Quem opera o ambiente: TOTVS Cloud direto ou parceiro, e o contrato de suporte/SLA | Define a quem pedir homologação, liberação de portas e usuário de integração | Bloqueante |
| 1.3 | Banco de dados usado (SQL Server ou Oracle) e se há uma base única para todas as coligadas | Afeta extração de histórico e modelagem de chaves de lançamento | Importante |
| 1.4 | Módulos licenciados: Compras, Estoque, Gestão Financeira, Livros Fiscais, TOTVS Colaboração/TSS | Mostra o que podemos usar e o que teria custo extra | Bloqueante |
| 1.5 | Licenciamento de integração: o acesso por API consome licença de usuário? Há licença específica? | Pode gerar custo recorrente ou limitar usuários simultâneos | Importante |
| 1.6 | Atualizado: mapa de coligadas, filiais e unidades: 20 CNPJs, 3 SCPs e as 8 unidades de Brasília que dividem um CNPJ; qual cadastro do RM liga cada unidade ao centro de custo | Define como a aplicação escolhe coligada, filial, centro de custo e local de estoque a partir da unidade escolhida no app | Importante |

## 2. Acesso, segurança e ambiente de homologação

Sem um ambiente de teste e um caminho de rede autorizado, nenhuma integração pode ser validada com segurança.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 2.1 | Ambiente de homologação: cópia da base de produção, prazo para disponibilizar e frequência de atualização | Todo teste de lançamento por API deve ocorrer fora da produção | Bloqueante |
| 2.2 | Usuário de integração dedicado, com perfil mínimo (inclusão de movimento, financeiro, leitura de cadastros) | Evita usar login de pessoa e limita o dano de um erro | Bloqueante |
| 2.3 | Caminho de rede: Web Services expostos na internet, VPN ou liberação de IP; portas e certificado TLS | A aplicação web e o RM precisam se enxergar | Bloqueante |
| 2.4 | Autenticação das chamadas (usuário e senha, token), validade da sessão e política de troca de senha | Define como guardar credenciais e renovar acesso | Importante |
| 2.5 | Atualizado: auditoria: como o RM registra quem criou o movimento e se dá para marcar a origem e o aprovador (Fiscal 1 ou Fiscal 2) em campo livre ou histórico, já que o lançamento usará um usuário de integração | Permite separar lançamentos automáticos dos manuais e rastrear erros | Importante |
| 2.6 | Exigências da TOTVS Cloud para sistemas externos (contrato, termo de proteção de dados, testes de segurança) | Evita bloqueio tardio na entrada em produção | Desejável |

## 3. Integração por API: movimento, itens, impostos e financeiro

Este é o ponto de maior risco: todo o desenho depende de o RM aceitar, por API, a criação completa do movimento e do título, com uma parcela por boleto. Os itens 3.1 a 3.6 devem ser respondidos primeiro.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 3.1 | Interfaces de integração disponíveis nesta versão (wsDataServer, wsProcess, wsConsultaSQL, APIs REST) e qual a TOTVS recomenda para criar movimento | Escolhe a tecnologia de integração | Bloqueante |
| 3.2 | Atualizado: existe API ou processo chamável equivalente à "inclusão de movimento por XML" do Recebimento de Materiais (busca pela chave e vínculo de itens)? A nota entra como movimento 1.2.02 (que gera o título) ou direto no Contas a Pagar? | Se existir, a lógica fiscal permanece no RM; se não, precisamos montar o movimento. A resposta decide quase toda a integração | Bloqueante |
| 3.3 | Se o movimento tiver de ser montado por nós: campos obrigatórios (cabeçalho, itens, tributos, rateio) e um exemplo de requisição para o tipo 1.2.02 | Permite construir e validar a integração | Bloqueante |
| 3.4 | Atualizado: cálculo de impostos: a calculadora do RM pode ser acionada por API ou roda ao salvar? Ela respeita o CFOP/CST informado? Plano B: dá para criar o movimento sem impostos calculados, identificado como pendente, para o fiscal concluir no RM? | Hoje o operador escolhe CFOP/CST e depois calcula os impostos; o fluxo rev. 3 prevê esse plano B se a API não calcular | Bloqueante |
| 3.5 | Atualizado: vínculo produto do fornecedor × produto do RM: onde fica, como consultar e criar por API e o que acontece com item novo (o fiscal vincula ou pede o cadastro) | Item sem vínculo vai para a fila de exceções e trava o lançamento até ser resolvido | Bloqueante |
| 3.6 | Atualizado: financeiro: o lançamento (boleto, valor, vencimento) nasce do movimento ao salvar/faturar ou é criado à parte? Como criar uma parcela por boleto, com valor e vencimento de cada um (a soma é o valor da nota) mesmo diferentes da condição de pagamento, e informar forma de pagamento e linha digitável | Nota com mais de um boleto gera uma parcela para cada um; hoje o operador integra ao financeiro como passo separado | Bloqueante |
| 3.7 | Atualizado: como informar centro de custo (rateio) e classificação financeira (3.01.013, fixa no protótipo) por item ou por movimento | A unidade escolhida no app define o centro de custo e a aplicação preenche os dois campos | Importante |
| 3.8 | Status do movimento: é possível criá-lo já recebido ou faturado, sem passos manuais? Que transições exigem processo | Evita que o lançamento fique pela metade | Importante |
| 3.9 | Atualizado: duplicidade: como o RM trata a mesma chave de acesso lançada duas vezes, como consultar se a nota já existe (inclusive lançada à mão durante a transição) e como repetir uma chamada sem criar cópia | Impede pagamento em duplicidade; o lançamento manual e o automático vão conviver no início | Bloqueante |
| 3.10 | Erros e reprocessamento: formato das mensagens, códigos de erro e se a criação de movimento e financeiro é atômica (tudo ou nada) | Define o tratamento de falhas na aplicação | Importante |
| 3.11 | Atualizado: local de estoque (001), data de entrada e competência: podem ser informados na criação? A competência é a da gravação (data do computador): que data o RM usa quando a gravação é por API e em que fuso o servidor da TOTVS Cloud trabalha? | Risco na virada do mês: aprovar em 31/10 e gravar em 01/11 (ou à noite, se o servidor usar outro fuso) lança a nota na competência errada | Importante |
| 3.12 | Atualizado: outros tipos de movimento (compra para estoque central, uso e consumo, frete, energia elétrica): códigos e particularidades; hoje só o 1.2.02 está pronto | A primeira versão fica no 1.2.02; os demais entram depois | Importante |
| 3.13 | Documentação oficial das APIs desta versão e um contato técnico para dúvidas durante o desenvolvimento | Reduz tentativa e erro | Desejável |
| 3.14 | Novo: recusa parcial: como registrar no RM cada decisão do fiscal: (A) nota de devolução e novo boleto, (B) lançar o valor da nota e descontar depois, (C) lançar só o valor aceito, com quantidade e valor diferentes do XML | O tipo de movimento, o vínculo com a nota original e o desconto no título mudam em cada caso | Importante |
| 3.15 | Novo: nota reemitida pelo fornecedor (nota nova, ligada à original): como relacionar as duas no RM e o que fazer com o movimento e o título da original | Evita pagar a nota original e a reemitida | Importante |
| 3.16 | Novo: anexos: é possível anexar ao movimento as fotos da DANFE e do boleto e o XML (por exemplo no GED do RM), ou só guardar um link? Limites de tamanho e formato | As fotos são a evidência do recebimento e do aceite | Desejável |

## 4. Cadastros e dados mestres

A aplicação precisa ler estes cadastros do RM para validar e sugerir valores, em vez de manter cópias próprias.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 4.1 | Atualizado: centros de custo: estrutura de códigos, como a unidade física (ex.: DASA) se liga a filial e CNPJ, e como consultar por API; lista de CNPJ do destinatário por unidade | A unidade escolhida no app define o centro de custo, inclusive nas 8 unidades de Brasília com o mesmo CNPJ; o CNPJ da nota é conferido contra a unidade e a nota de outra unidade bloqueia o envio | Bloqueante |
| 4.2 | Atualizado: classificações financeiras: o protótipo trata 3.01.013 (insumos) como fixa; confirmar se vale para todas as notas do 1.2.02 ou se há exceções, e a lista das usadas para gasto operacional e investimento | Hoje o padrão cobre 70% a 80% das notas; se houver exceções, a regra fixa precisa de uma saída | Importante |
| 4.3 | Atualizado: fornecedores: consulta por CNPJ, o que ocorre se o fornecedor não existe, quem o cadastra e como (API ou cadastro manual) e onde ficam o contato e o e-mail do fornecedor | Fornecedor sem cadastro deixa a nota em espera no fiscal, e o aviso ao fornecedor precisa de um contato | Bloqueante |
| 4.4 | Atualizado: produtos e unidades de medida: como consultar produtos, a conversão de unidade entre fornecedor e RM e quem cadastra produto novo | Evita itens ligados com quantidade errada e define quem destrava o item novo | Importante |
| 4.5 | Locais de estoque e a relação de cada unidade com estoque central ou aplicação direta | Hoje o local é sempre 001 na entrega direta; o protótipo o trata como fixo | Importante |
| 4.6 | Forma de consultar cadastros (consulta SQL cadastrada, DataServer), limites de volume e frequência de mudança | Define cache e sincronização na aplicação | Importante |
| 4.7 | Quem avisa quando um cadastro novo é criado (novo centro de custo, nova unidade) | Mantém a aplicação alinhada sem reprocessos | Desejável |

## 5. Regras fiscais: CFOP/CST e cálculo de impostos

CFOP/CST é o campo que mais exige decisão hoje, porque muda por fornecedor e estado e não há regra fechada. Estas perguntas dizem quanto dele o próprio RM já resolve. No fluxo rev. 3 ele é o único campo que a IA sugere; os demais seguem regras fixas.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 5.1 | O RM converte o CFOP de saída do emitente (ex.: 5101) no CFOP de entrada automaticamente? Existe tabela de conversão parametrizada? | Pode eliminar parte da escolha manual | Importante |
| 5.2 | Como o RM trata CST/CSOSN de entrada, incluindo Simples Nacional (ex.: CSOSN 0102) e as combinações usadas (tributado, redução de base, isento) | Define as combinações possíveis e as que são exceção | Importante |
| 5.3 | Existe regra de tributação ou natureza de operação configurável por fornecedor, UF e produto que determine CFOP/CST? | Se existir, parte da automação vira configuração do RM, sem IA | Importante |
| 5.4 | Regime tributário de cada SCP e regras de crédito de ICMS, PIS e COFINS por filial | Os mesmos itens podem ter tratamento diferente por empresa | Importante |
| 5.5 | A inclusão por API gera livros fiscais e alimenta a escrituração da mesma forma que a tela? | Garante que o fiscal não perca registros | Importante |
| 5.6 | Atualizado: responsável fiscal ou contábil que define e aprova as regras de CFOP/CST usadas na automação, incluindo a regra de CST, hoje a definir | Regra tributária sugerida pelo sistema precisa de dono; a aprovação em lote da fase 2 exige a regra de CST | Bloqueante |
| 5.7 | Suporte da release do RM aos campos novos da reforma tributária (IBS/CBS) presentes no XML e o cronograma de atualização | Mudanças de layout podem quebrar a leitura e o cálculo | Desejável |
| 5.8 | Novo: aprovação em lote (fase 2): quando uma regra aprendida pode ser aplicada sem revisão individual (mínimo de confirmações, fornecedores elegíveis) e quem pode desativá-la | A IA só sugere CFOP/CST; sem critério, o lote repetiria um erro em várias notas | Importante |
| 5.9 | Novo: aceite do recebimento: a foto da DANFE com aceite manuscrito, usuário e horário registrados no app vale como comprovante para o fiscal e o contábil? | Define se a evidência do app basta ou se o aceite manuscrito precisa seguir guardado | Importante |

## 6. XML, documentos eletrônicos e manifestação do destinatário

A aplicação precisa do XML pela chave de acesso, e a recusa de carga pode exigir um evento na Sefaz. Falta definir de onde o XML vem e quem registra o evento.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 6.1 | O RM usa TOTVS Colaboração ou TSS? Está configurado para os 20 CNPJs? | É o caminho nativo para XML e eventos de NF-e | Bloqueante |
| 6.2 | De onde o RM busca o XML hoje ao informar a chave (Distribuição DF-e da Sefaz, plataforma de assinatura ou outra fonte) | Define se a aplicação precisa de outra fonte | Bloqueante |
| 6.3 | É possível obter o XML por API a partir da chave de acesso, ou só pelo importador da tela? | Sem isso, a aplicação depende de outra fonte de XML | Bloqueante |
| 6.4 | Atualizado: plataforma de assinatura que recebe a NF-e na emissão: produto, API ou exportação de XML, webhook e custo. Ela também lista as notas esperadas por CNPJ e informa o cancelamento feito pelo fornecedor (até 24 h)? | O app mostra as notas esperadas e avisa o cancelamento; sem essa API, a lista precisa de outra fonte (TSS ou Distribuição DF-e) | Importante |
| 6.5 | Certificados digitais: quais CNPJs têm certificado, tipo (A1 ou A3), onde estão instalados e prazo de renovação | A consulta direta à Sefaz exige certificado de cada CNPJ | Importante |
| 6.6 | Atualizado: manifestação do destinatário (ciência, confirmação, desconhecimento, operação não realizada): o RM registra e pode ser acionado por API? O que se registra na recusa total e o que na recusa parcial (nota de devolução)? | Atende a recusa de carga no app; o registro na Sefaz ainda precisa ser definido com o fiscal | Importante |
| 6.7 | Atualizado: nota ainda não disponível na Sefaz no momento do recebimento: atraso típico, como o RM se comporta e se o movimento pode ser incluído sem XML quando a nova busca falhar (o fiscal conclui no RM) | O fluxo prevê nova busca do XML e, se falhar, conclusão pelo fiscal; o app alerta a nota esperada que não chegou há mais de 24 h | Importante |
| 6.8 | Atualizado: validação da chave: o RM confere dígito verificador e situação (autorizada ou cancelada)? Depois do lançamento, há evento ou consulta que avise o cancelamento, e como cancelar o movimento e o título já criados? | Evita pagar nota cancelada; o monitoramento depois do lançamento está a validar com a TOTVS | Importante |
| 6.9 | Outros documentos no escopo futuro (CT-e de frete, energia elétrica, NFS-e) e onde ficam os XMLs | Define a evolução depois da NF-e de insumos | Desejável |

## 7. Histórico de dados para a base de conhecimento

O histórico de lançamentos cruzado com os XMLs permite medir quanto do CFOP/CST é previsível, antes de o primeiro operador usar o sistema novo.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 7.1 | Forma de acesso de leitura ao histórico: consulta SQL cadastrada, relatório, exportação ou acesso somente leitura ao banco | Em ambiente hospedado o acesso direto ao banco nem sempre é liberado | Bloqueante |
| 7.2 | Atualizado: entidades a extrair: movimento (cabeçalho, itens, tributos), rateio por centro de custo, financeiro e vínculos de produto, com foco no CFOP e no CST finais por fornecedor, UF e produto (o único alvo da IA) | Formam o conjunto de treino e de conferência; classificação, forma de pagamento, local de estoque e competência seguem regras fixas | Importante |
| 7.3 | Período disponível, volume por ano e desde quando os dados seguem o padrão atual de lançamento | Define a quantidade de exemplos por fornecedor | Importante |
| 7.4 | Como identificar lançamentos corrigidos depois (alteração, estorno, cancelamento) e se o RM guarda o histórico de edição | Corrigido depois é o principal sinal de que o lançamento estava errado | Importante |
| 7.5 | Onde ficam os XMLs das notas já lançadas (por exemplo no GED do RM) e como relacioná-los ao movimento pela chave | Sem o XML, o histórico não mostra a origem de CFOP/CST | Importante |
| 7.6 | Janelas e limites de extração para não afetar o desempenho da operação | Evita lentidão no RM em horário de lançamento | Importante |
| 7.7 | Autorização contratual da TOTVS Cloud para extrair e tratar esses dados fora do ambiente | Pode exigir termo ou aprovação formal | Desejável |

## 8. Financeiro, pagamento e conferência

Hoje a equipe de lançamento e a pessoa que paga conferem à mão o RM contra a pasta do dia. Estas perguntas dizem se a conferência e o pagamento podem ser automatizados sobre os dados do RM.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 8.1 | Atualizado: consultas ou relatórios para listar movimentos e títulos por dia, filial e chave de acesso, via API, com as parcelas (valor, vencimento e linha digitável) | Base da conferência automática por parcela entre a aplicação e o RM; a divergência bloqueia a nota na lista de pagamento | Bloqueante |
| 8.2 | Atualizado: campo do título que guarda a linha digitável ou o código de barras de cada boleto (por parcela) | A lista de pagamento já traz a linha digitável validada; o RM precisa guardá-la por parcela | Importante |
| 8.3 | Geração de remessa bancária (CNAB) de pagamento para o Itaú: layout, processo e se pode ser feita por lote | Permite pagar por lote em vez de manualmente | Importante |
| 8.4 | Integração com DDA ou extrato bancário para conferir boletos recebidos contra os títulos | Detecta boleto divergente ou não lançado | Desejável |
| 8.5 | Atualizado: baixa de título pago: a aplicação marca a nota como paga no fim do ciclo; como refletir isso no RM (baixa por API, retorno bancário ou baixa manual) e qual é a fonte do "pago" | Fecha o ciclo e evita pagamento em duplicidade | Importante |
| 8.6 | Correção ou cancelamento de movimento e título criados por API: processo, permissões e impacto fiscal e financeiro | Todo erro precisa ter caminho de correção definido | Importante |
| 8.7 | Atualizado: consulta de títulos a vencer por data e filial, para reconciliar a lista por vencimento e o compromisso do mês (valor e vencimento vindos do app) | Substitui o script diário que move arquivos por vencimento; o gestor financeiro vê o que vence no mês | Importante |
| 8.8 | Fluxo de aprovação de pagamento existente no RM, se houver | Pode ser exigência para títulos criados automaticamente | Desejável |

## 9. Requisitos não funcionais: desempenho, limites, suporte e custo

O volume é modesto (100 a 200 notas por dia), mas a integração precisa continuar estável quando o RM atualiza, fica lento ou sai do ar.

| # | O que levantar | Por que importa | Prioridade |
| --- | --- | --- | --- |
| 9.1 | Limites de uso da API: requisições por minuto, tamanho de lote, tempo máximo por chamada | Dimensiona os picos da virada do mês (150 a 200 notas por dia) | Importante |
| 9.2 | Tempo típico de criação de um movimento completo e horários de maior carga do RM | Define se o envio é imediato ou em fila | Importante |
| 9.3 | Disponibilidade contratada e janelas de manutenção | A aplicação deve guardar e reenviar lançamentos se o RM estiver fora do ar | Importante |
| 9.4 | Política de atualização do RM: aviso prévio e compatibilidade das APIs após mudança de release | Evita que uma atualização quebre a integração sem aviso | Importante |
| 9.5 | Canal e prazo de suporte técnico para dúvidas de integração e custo de horas de consultoria | Prevê o ritmo do desenvolvimento | Importante |
| 9.6 | Custos envolvidos: licenças, uso de API, ambiente de homologação adicional, horas do parceiro | Entra no orçamento do projeto | Importante |
| 9.7 | Acesso a logs de integração do RM para diagnosticar falhas | Acelera a correção de erros em produção | Desejável |
| 9.8 | Ponto de restauração ou backup antes de ativar a integração em produção | Reduz o risco de correção em massa | Desejável |

## 10. Responsáveis e próximos passos

A reunião técnica precisa reunir estes perfis, porque as perguntas cruzam infraestrutura, compras, financeiro e fiscal.

| Perfil | Responde |
| --- | --- |
| Responsável pelo ambiente (TOTVS Cloud ou parceiro) | Seções 1, 2 e 9: versão, homologação, rede, usuário de integração, limites e suporte |
| Consultor RM de Compras e Estoque | Seções 3 e 4: movimento por API, vínculo de produto, tipos de movimento, recusa parcial, nota reemitida e cadastros |
| Consultor RM Financeiro | Seção 8 e itens 3.6 e 4.2: título, parcela por boleto, remessa bancária e baixa |
| Consultor RM Fiscal (TSS ou Colaboração) | Seções 5 e 6: CFOP/CST, impostos, XML e manifestação do destinatário |
| Contador ou responsável fiscal da empresa | Itens 5.4, 5.6, 5.8 e 5.9: regime por SCP, regra de CST, aprovação em lote e aceite do recebimento |
| Administrador da plataforma de assinatura | Item 6.4: acesso ao XML por API ou exportação |

**Decisões internas pendentes (da Cook, não da TOTVS)**

- Prazos para notas em espera (valor divergente, tipo a definir, fornecedor sem cadastro) e quem é avisado quando vencem.
- Quem cadastra produto novo e fornecedor sem cadastro, e o contato do fornecedor para os avisos.
- Quantas confirmações uma regra aprendida precisa para valer na fase 2.
- Meta de ganho: hoje são cerca de 2 minutos por nota; o tempo por nota e o acerto das sugestões ainda estão "a medir".
- Escopo de tipos de movimento: só o 1.2.02 está pronto; frete, energia, uso e consumo e estoque central ficam fora da primeira versão.

**Próximos passos**

1. Confirmar a versão do RM pela opção Sobre do próprio sistema e identificar quem administra o ambiente.
2. Enviar este documento ao responsável e agendar a reunião técnica.
3. Priorizar as respostas bloqueantes: 3.1 a 3.6, 3.9, 4.1, 4.3, 5.6, 6.1 a 6.3, 7.1 e 8.1.
4. Em homologação, criar por API uma nota real (a NF 9.675 do exemplo, com item, impostos e financeiro) e comparar com o lançamento manual.
5. Repetir o teste nos casos de borda: nota com dois boletos (uma parcela por boleto), recusa parcial A, B e C, nota reemitida, nota cancelada depois de lançada, nota duplicada e gravação na virada do mês.
6. Só então fechar o escopo da primeira versão e o cronograma.
