# Tem BR jogando?

Antes de comprar um jogo online, descubra se tem brasileiro jogando: servidor no Brasil, ping estimado, horário que lota e comunidade em português. Já tem o jogo? Ache um servidor BR pra entrar.

**Usar:** https://douglassvieira.github.io/tem-br-jogando/

Catálogo com 44 jogos (26/12/2026): selo **Verificado**, **Conferindo** ou **Sem servidor BR** em cada card, com a fonte da conferência. Ping só aparece com fonte, sempre como estimativa — sem prova, aparece "conferindo", nunca "não tem".

## Ajudante (Cloudflare Worker + D1)

A pasta `worker/` tem o ajudante próprio desta ferramenta: pedido de jogo entra na fila, o pesquisador confere na Steam oficial e nada aparece pro público antes da aprovação no painel.

- `worker/tem-br-jogando-ajudante.js` — código pra colar no Worker `tem-br-jogando-ajudante`
- `worker/schema.sql` — formato do banco D1 (o Worker cria as tabelas sozinho)
- `worker/INSTRUCOES-CLOUDFLARE.txt` — passo a passo curto pra ligar

Criado por DouglasSVieira

© 2026 DouglasSVieira — não copiar, revender ou repassar sem autorização
