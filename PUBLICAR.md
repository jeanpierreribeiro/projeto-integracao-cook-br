# Publicar na Vercel com código de acesso

O site é a pasta `projeto`. O arquivo `middleware.js` roda na Vercel antes de qualquer arquivo ser entregue. Sem o código, nenhuma página, tela, PDF ou fluxograma é servido. A pessoa vai para `login.html`, digita o código e recebe uma sessão de 7 dias.

## 1. Variáveis de ambiente (obrigatório)

No projeto da Vercel, em **Settings → Environment Variables**, crie:

| Nome | Valor |
|---|---|
| `ACCESS_CODE` | o código que você vai passar para as pessoas |
| `SESSION_SECRET` | um texto longo e aleatório (ex.: saída de `openssl rand -hex 32`) |

Sem `ACCESS_CODE` o site responde "Acesso não configurado" e não mostra nada.
Trocar qualquer uma das duas derruba todas as sessões abertas: é assim que se revoga o acesso.

## 2. Publicar

**Pela linha de comando**, dentro da pasta `projeto`:

```bash
npm i -g vercel
vercel            # primeira vez: cria o projeto (Framework: Other, sem build)
vercel env add ACCESS_CODE production
vercel env add SESSION_SECRET production
vercel --prod
```

**Pelo GitHub:** suba a pasta para um repositório, importe na Vercel e, se a pasta não for a raiz do repositório, informe `projeto` em **Root Directory**. Framework Preset: **Other**, sem Build Command.

Depois de criar as variáveis, faça um novo deploy para elas valerem.

## 3. Conferir

1. Abra o endereço em uma janela anônima: deve cair em `/login.html`.
2. Tente abrir direto `/app-filial/Login.dc.html`: também deve ir para o login.
3. Digite o código: volta para a página que você tentou abrir.
4. O botão **Sair**, no topo da página inicial, encerra a sessão.

## Rotas

| Rota | O que faz |
|---|---|
| `/login.html` | página de acesso (pública) |
| `/api/entrar` | recebe o código (POST) e cria a sessão |
| `/api/sair` | encerra a sessão |
| todo o resto | exige sessão válida |

O código nunca vai para o navegador nem para os arquivos do site: fica só na variável de ambiente. Use um código longo; cada tentativa errada espera cerca de 1 segundo, mas não há bloqueio por número de tentativas.
