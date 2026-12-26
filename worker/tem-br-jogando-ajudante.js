// Tem BR jogando? — ajudante automatizado (Cloudflare Worker + D1)
// Criado por DouglasSVieira — © 2026 DouglasSVieira, não copiar, revender ou repassar sem autorização
//
// Padrão igual ao Tem PT-BR?: catálogo cresce sozinho.
// - Pessoa busca/pede um jogo -> entra na fila como "conferindo".
// - Pesquisador (cron) confere em fontes oficiais (Steam) e preenche só o
//   que a fonte prova. Servidor BR/ping/comunidade/horário sem prova oficial
//   ficam "Conferindo" — ping NUNCA é inventado.
// - Achado fica "aguardando" e só aparece pro público depois que o Douglas
//   aprova no painel (/painel, senha ADMIN_KEY, trava 5 erros = 15 min).
// - Fonte bloqueada/sem resposta = continua "conferindo", nunca "não tem".
//
// Bindings necessários: D1 "DB". Secret: ADMIN_KEY. Cron: a cada 6 horas.

const VERSAO = "2026-12-26-ajudante-v2";
const CONFERINDO = "Conferindo";

// Catálogo conferido (30 de 24/12/2026 + 20 reconferidos em 26/12/2026). Entram aprovados.
const SEMENTE = [
 {
  "nome": "Counter-Strike 2",
  "selo": "verificado",
  "servidor": "Sim, São Paulo (rede da Valve)",
  "ping": "7 a 40 ms (estimativa, varia por cidade)",
  "pico": "Conferindo",
  "comunidade": "Sim, muito brasileiro",
  "solo": "Dá pra treinar sozinho",
  "veredito": "✅ Tem BR jogando: servidor da Valve em São Paulo e comunidade enorme.",
  "alerta": 0,
  "link": "https://www.counter-strike.net/pt-br",
  "fonte": "Configuração pública da rede da Valve (Steam API), lida em 18/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://smoothcore.gg/guias/servidores-de-cs2-para-brasil/",
  "comoEntrar": "Entra pelo menu do jogo; em Configurações › Jogo › Telemetria dá pra ligar a exibição do ping e limitar o ping máximo da fila."
 },
 {
  "nome": "Dota 2",
  "selo": "verificado",
  "servidor": "Sim, região América do Sul (ponto da Valve em São Paulo)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Não, é em time",
  "veredito": "✅ Tem BR jogando: quem joga do Brasil usa a região América do Sul.",
  "alerta": 0,
  "link": "https://www.dota2.com/",
  "fonte": "Configuração pública da rede da Valve (Steam API, revisão 16/12/2026); reconferido 26/12/2026",
  "fonteUrl": "https://smoothcore.gg/guias/dota-2-regiao-america-do-sul-como-conferir/",
  "comoEntrar": "Na tela de jogar, marca só a região América do Sul antes de entrar na fila."
 },
 {
  "nome": "PUBG: Battlegrounds",
  "selo": "verificado",
  "servidor": "Sim, região América do Sul (SA) própria",
  "ping": "30 a 80 ms (estimativa relatada)",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR presente",
  "solo": "Sim, tem modo solo",
  "veredito": "✅ Tem BR jogando: região SA separada de novo desde dez/2024, depois da fusão com a América do Norte dar ping alto.",
  "alerta": 0,
  "link": "https://pubg.com/pt-br",
  "fonte": "Notas oficiais da KRAFTON (regiões SA/NA separadas); conferido contra a Atualização 44.2 em 20/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://senseos.gg/guides/pubg-battlegrounds/servers-and-regions/",
  "comoEntrar": "O jogo escolhe a região sozinho; confere em Network Debug Statistics se caiu na SA."
 },
 {
  "nome": "Apex Legends",
  "selo": "verificado",
  "servidor": "Sim, São Paulo — mas atenção ao teste de dez/2026",
  "ping": "32 a 60 ms no servidor BR (estimativa); maior nos modos do teste",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Não, é em esquadrão",
  "veredito": "⚠️ Tem BR, com cuidado: de 2/dez/2026 até o fim da divisão (início de jan/2027), Wildcard e Mixtape unem o Brasil ao US Central em horário fraco — ping maior nesses modos. Battle Royale e Ranqueada fora do teste; servidor de São Paulo não foi desligado.",
  "alerta": 1,
  "link": "https://www.ea.com/pt-br/games/apex-legends",
  "fonte": "Anúncio da Respawn (Apex Live Comms) de 01/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://www.exitlag.com/blog/apex-legends-regional-matchmaking/",
  "comoEntrar": "Na tela inicial, escolhe o centro de dados São Paulo (canto inferior esquerdo). Nos modos Wildcard/Mixtape em horário fraco a fila pode cair nos EUA durante o teste."
 },
 {
  "nome": "EA SPORTS FC 27",
  "selo": "verificado",
  "servidor": "Sim, data center em São Paulo (lista oficial da EA)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR enorme",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Tem BR jogando: a EA lista São Paulo entre os data centers do FC; o jogo escolhe o melhor centro, nem sempre o mais perto.",
  "alerta": 0,
  "link": "https://www.ea.com/pt-br/games/ea-sports-fc/fc-27/buy",
  "fonte": "EA Help, lista oficial de data centers do EA SPORTS FC (inclui São Paulo); lançamento 25/09/2026; reconferido 26/12/2026",
  "fonteUrl": "https://help.ea.com/en/articles/ea-sports-fc/game-data-centers-fc/",
  "comoEntrar": "Não dá pra escolher o servidor: o jogo conecta no data center que ele julga melhor pra tua conexão."
 },
 {
  "nome": "ROB RUN",
  "selo": "sem-br",
  "servidor": "Não tem servidor no Brasil nem na América do Sul",
  "ping": "Conferindo (servidor longe: Europa ou Leste dos EUA)",
  "pico": "Servidor novo todo dia: 14h (EU) e 22h (East US), horário de Brasília",
  "comunidade": "Conferindo",
  "solo": "Sim, modo Solo desde 10/12/2026",
  "veredito": "❌ Sem BR por enquanto: só regiões EU e East US. A Kefir promete regiões novas sem data e sem citar a América do Sul.",
  "alerta": 1,
  "link": "https://battlehub.com.br/rob-run-servidores/",
  "fonte": "Anúncios oficiais da Kefir na Steam (04/11 e 13/11/2026); estado conferido em 24/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://battlehub.com.br/rob-run-servidores/",
  "comoEntrar": "Escolhe a região (EU ou East US) na prisão, em Configurações › Outro › Região. Servidor novo abre todo dia nos horários acima."
 },
 {
  "nome": "Path of Exile 2",
  "selo": "verificado",
  "servidor": "Sim, gateway São Paulo",
  "ping": "15 a 30 ms (estimativa relatada, varia por cidade)",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Tem BR jogando: gateway em São Paulo e textos em português do Brasil; versão 1.0 lançada em 11/12/2026.",
  "alerta": 0,
  "link": "https://www.pathofexile.com/",
  "fonte": "Entrevista do diretor Jonathan Rogers confirmando servidores locais na região (dez/2026) e lista de gateways com São Paulo; reconferido 26/12/2026",
  "fonteUrl": "https://alternativanerd.com.br/games/path-of-exile-2-promete-uma-revolucao-na-versao-1-0/",
  "comoEntrar": "Na tela de login, escolhe o gateway São Paulo (não deixa no automático)."
 },
 {
  "nome": "Deadlock",
  "selo": "conferindo",
  "servidor": "Região América do Sul existe; cidade conferindo (Valve não publica a lista)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Conferindo",
  "solo": "Não, é 6 contra 6",
  "veredito": "⏳ Conferindo: tem região América do Sul, mas as fontes divergem sobre a cidade (relatos de Santiago; ponto de rede da Valve em São Paulo) e a Valve não publica a lista oficial. Ainda em teste fechado.",
  "alerta": 1,
  "link": "https://ntgame.com/en/deadlock/co-op/",
  "fonte": "Fontes da comunidade conferidas em dez/2026, sem lista oficial da Valve; reconferido 26/12/2026",
  "fonteUrl": "https://ntgame.com/en/deadlock/co-op/",
  "comoEntrar": "A região é escolhida sozinha pelo jogo; não há seletor oficial de região."
 },
 {
  "nome": "Slay the Spire 2",
  "selo": "verificado",
  "servidor": "Não tem servidor público — cooperativo só por convite de amigos da Steam",
  "ping": "Depende da conexão com quem hospeda a partida",
  "pico": "Não se aplica (sem fila pública)",
  "comunidade": "Conferindo",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "✅ Dá pra jogar com BR: cooperativo online até 4 jogadores, mas só convidando amigos da Steam — não tem busca pública de partida. Acesso antecipado desde 05/03/2026.",
  "alerta": 0,
  "link": "https://playtested.guide/slay-the-spire-2/guides/faq/",
  "fonte": "FAQ oficial da Mega Crit e página da Steam, conferidos em dez/2026; reconferido 26/12/2026",
  "fonteUrl": "https://playtested.guide/slay-the-spire-2/guides/faq/",
  "comoEntrar": "Um jogador cria a partida cooperativo no menu e convida os amigos pela lista da Steam."
 },
 {
  "nome": "AION 2",
  "selo": "verificado",
  "servidor": "Sim, região América do Sul com 12 servidores (cidade não divulgada)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, interface em português do Brasil",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Tem BR jogando: servidores próprios da América do Sul desde o lançamento global em 05/10/2026, grátis na Steam e no PURPLE.",
  "alerta": 0,
  "link": "http://ezgame.com.br/blog/aion-2-servidores-america-do-sul",
  "fonte": "Avisos oficiais da NC (lista de servidores da América do Sul), apurados em 23/11/2026; reconferido 26/12/2026",
  "fonteUrl": "http://ezgame.com.br/blog/aion-2-servidores-america-do-sul",
  "comoEntrar": "Escolhe a região América do Sul e um servidor da tua facção (Elyos ou Asmodiano) ao criar o personagem."
 },
 {
  "nome": "WARDOGS",
  "selo": "verificado",
  "servidor": "Sim, região América do Sul no navegador de servidores (cidade não confirmada)",
  "ping": "Conferindo",
  "pico": "Perto das 21h (horário de São Paulo, média da semana)",
  "comunidade": "Sim, servidores da comunidade na região",
  "solo": "Não, é batalha em equipes",
  "veredito": "✅ Tem BR jogando: região América do Sul própria, com média de centenas de jogadores; acesso antecipado desde 10/09/2026.",
  "alerta": 0,
  "link": "https://wardogservers.com/pt-br/communities/region/south-america",
  "fonte": "Navegador de servidores do jogo (região América do Sul) e estatísticas da região, dez/2026; reconferido 26/12/2026",
  "fonteUrl": "https://www.exitlag.com/blog/wardogs-server-list/",
  "comoEntrar": "Em DEPLOY › SERVER BROWSER, filtra a região South America e escolhe servidor oficial ou da comunidade."
 },
 {
  "nome": "ARC Raiders",
  "selo": "verificado",
  "servidor": "Sim, região América do Sul (Brasil na lista oficial de regiões)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "✅ Tem BR jogando: região sul-americana própria; a cidade exata (relatos de São Paulo) não foi confirmada pela Embark.",
  "alerta": 0,
  "link": "https://www.arcraiders.com/",
  "fonte": "Lista oficial de regiões da Embark (inclui Brasil/América do Sul), conferida em 18/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://smoothcore.gg/guias/arc-raiders-servidores-status-como-conferir/",
  "comoEntrar": "Em Configurações (engrenagem) › Gameplay › Server, escolhe a região América do Sul em vez de automática."
 },
 {
  "nome": "Marvel Rivals",
  "selo": "verificado",
  "servidor": "Sim, nó São Paulo (guia oficial do jogo)",
  "ping": "Conferindo (o jogo mostra o ping de cada nó)",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Não, é em time",
  "veredito": "✅ Tem BR jogando: São Paulo é um dos nós oficiais que dá pra marcar no seletor de servidor.",
  "alerta": 0,
  "link": "https://www.marvelrivals.com/",
  "fonte": "Guia oficial Server Selection do Marvel Rivals, lido em 19/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://smoothcore.gg/guias/servidores-de-marvel-rivals-como-elegir-nodo/",
  "comoEntrar": "Na tela Jogar, toca no nome do servidor no lobby, marca só São Paulo e confirma."
 },
 {
  "nome": "Delta Force",
  "selo": "verificado",
  "servidor": "Sim, localidade São Paulo (lista oficial)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR presente",
  "solo": "Não, é em esquadrão",
  "veredito": "✅ Tem BR jogando: São Paulo está na lista oficial de localidades para a América do Sul.",
  "alerta": 0,
  "link": "https://smoothcore.gg/jogos/delta-force/",
  "fonte": "Lista oficial de localidades da beta aberta global (inclui São Paulo), conferida em 18/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://smoothcore.gg/guias/delta-force-ping-alto/",
  "comoEntrar": "Na tela inicial, confere a opção de trocar o nó e escolhe São Paulo."
 },
 {
  "nome": "Palworld",
  "selo": "verificado",
  "servidor": "Sim, servidores dedicados da comunidade BR",
  "ping": "Depende do servidor escolhido",
  "pico": "Conferindo",
  "comunidade": "Sim, Discord Palworld Brasil com milhares de membros",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "✅ Tem BR jogando: comunidade brasileira com servidores dedicados 24h pra entrar pela lista do jogo.",
  "alerta": 0,
  "link": "https://discord.com/servers/palworld-brasil-1197575525170950226",
  "fonte": "Discord Palworld Brasil (2.544 membros) e servidor Palworld Brasil Network, conferidos em 26/12/2026",
  "fonteUrl": "https://palworldextreme.com.br/",
  "comoEntrar": "No menu, Participar no modo multijogador › Da comunidade, procura pelo nome do servidor BR (ex.: Palworld Brasil Network)."
 },
 {
  "nome": "Valheim",
  "selo": "verificado",
  "servidor": "Sim, servidores dedicados da comunidade BR (ex.: Vikings Brasil, 24h)",
  "ping": "Depende do servidor escolhido",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "✅ Tem BR jogando: servidor brasileiro dedicado online 24 horas, com comunidade ativa.",
  "alerta": 0,
  "link": "https://valheim.hexium.gg/mods/Vikings_Brasil/Vikings_Brasil",
  "fonte": "Página do servidor Vikings Brasil, atualizada em 19/12/2026; reconferido 26/12/2026",
  "fonteUrl": "https://valheim.hexium.gg/mods/Vikings_Brasil/Vikings_Brasil",
  "comoEntrar": "Segue o passo a passo do servidor escolhido (o Vikings Brasil pede o modpack indicado no Discord deles)."
 },
 {
  "nome": "Aniimo",
  "selo": "conferindo",
  "servidor": "Região Americas (inclui o Brasil; sem América do Sul separada, cidade não divulgada)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Conferindo",
  "solo": "Dá pra jogar sozinho",
  "veredito": "⏳ Conferindo ping e comunidade: o Brasil joga no servidor Americas junto com o resto do continente; lançado em 16/09/2026, com português do Brasil.",
  "alerta": 1,
  "link": "https://aniimotools.dev/pt-br/guides/server-status/",
  "fonte": "Avisos oficiais da Pawprint (3 servidores: Americas, Europe, Apac; Brasil no Americas), dez/2026; reconferido 26/12/2026",
  "fonteUrl": "https://aniimotools.dev/pt-br/guides/server-status/",
  "comoEntrar": "Escolhe o servidor Americas ao começar — o progresso não passa de um servidor pro outro."
 },
 {
  "nome": "Enshrouded",
  "selo": "conferindo",
  "servidor": "Servidores dedicados da comunidade (hospedagem no Brasil existe)",
  "ping": "Depende do servidor escolhido",
  "pico": "Conferindo",
  "comunidade": "Conferindo",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "⏳ Conferindo comunidade BR pública: dá pra jogar em servidor dedicado hospedado no Brasil (até 16 jogadores), mas ainda não confirmamos uma comunidade BR pública ativa.",
  "alerta": 1,
  "link": "https://www.4netplayers.com/pt/servidor-de-jogos/enshrouded/",
  "fonte": "Hospedagens com servidor dedicado de Enshrouded em São Paulo, conferidas em 26/12/2026",
  "fonteUrl": "https://www.4netplayers.com/pt/servidor-de-jogos/enshrouded/",
  "comoEntrar": "Pela lista de servidores do jogo, procura um servidor brasileiro ou entra no servidor do teu grupo."
 },
 {
  "nome": "Heartopia",
  "selo": "conferindo",
  "servidor": "Servidor America/Global (sem América do Sul separada)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Conferindo",
  "solo": "Dá pra jogar sozinho",
  "veredito": "⏳ Conferindo ping e comunidade BR: lançado em 07/01/2026, grátis, com português do Brasil e eventos ativos em dez/2026; o Brasil joga no servidor America/Global.",
  "alerta": 1,
  "link": "https://heartopia.life/pt-br/events/wintertide-wishes/",
  "fonte": "Anúncios oficiais da XD Games (temporada de 19/12/2026) e horários por servidor America/Global; reconferido 26/12/2026",
  "fonteUrl": "https://savestate.com.br/heartopia-whimsy-business-wave/",
  "comoEntrar": "Entra pelo jogo e escolhe o servidor America/Global se ele perguntar a região."
 },
 {
  "nome": "RuneScape: Dragonwilds",
  "selo": "conferindo",
  "servidor": "Servidores dedicados da comunidade (hospedagem em São Paulo existe)",
  "ping": "Depende do servidor escolhido",
  "pico": "Conferindo",
  "comunidade": "Conferindo",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "⏳ Conferindo comunidade BR pública: servidores dedicados oficiais desde mar/2026 (até 6 jogadores), com hospedagem em São Paulo; comunidade BR pública ainda não confirmada.",
  "alerta": 1,
  "link": "https://www.adrenaline.com.br/games/runescape-dragonwilds-adiciona-opcao-de-servidores-dedicados/",
  "fonte": "Anúncio oficial de servidores dedicados (Jagex, mar/2026) e hospedagem com data center em São Paulo; reconferido 26/12/2026",
  "fonteUrl": "https://www.adrenaline.com.br/games/runescape-dragonwilds-adiciona-opcao-de-servidores-dedicados/",
  "comoEntrar": "Procura o mundo pelo nome exato na aba Público ou entra pelo código de convite do dono do servidor."
 },
 {
  "nome": "League of Legends",
  "selo": "verificado",
  "servidor": "Sim, no Brasil",
  "ping": "Menos de 60 ms",
  "pico": "Noite, perto das 21h",
  "comunidade": "Sim, Discord BR grande",
  "solo": "Não, é em time",
  "veredito": "✅ Vale jogar online: servidor BR e comunidade enorme.",
  "alerta": 0,
  "link": "https://www.leagueoflegends.com/pt-br/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Valorant",
  "selo": "verificado",
  "servidor": "Sim, São Paulo",
  "ping": "Menos de 40 ms",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR enorme",
  "solo": "Não, é em time",
  "veredito": "✅ Vale jogar online: servidor em São Paulo.",
  "alerta": 0,
  "link": "https://playvalorant.com/pt-br/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Fortnite",
  "selo": "verificado",
  "servidor": "Sim, São Paulo",
  "ping": "8 a 45 ms (varia por região)",
  "pico": "19h às 23h",
  "comunidade": "Sim, com torneio oficial BR",
  "solo": "Sim, tem modo solo",
  "veredito": "✅ Vale jogar online: servidor BR e lota à noite.",
  "alerta": 0,
  "link": "https://www.fortnite.com/?lang=pt-BR",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Free Fire",
  "selo": "verificado",
  "servidor": "Sim, São Paulo e Nordeste",
  "ping": "20 a 60 ms",
  "pico": "20h às 23h",
  "comunidade": "Sim, uma das maiores do mundo",
  "solo": "Sim, tem modo solo",
  "veredito": "✅ Vale jogar online: região Brasil própria.",
  "alerta": 0,
  "link": "https://ff.garena.com/pt/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Roblox",
  "selo": "verificado",
  "servidor": "Parcial, São Paulo",
  "ping": "Varia, nem toda partida cai no BR",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR gigante",
  "solo": "Sim, depende do jogo dentro dele",
  "veredito": "⚠️ Cuidado: nem toda partida roda no servidor BR, o ping pode subir.",
  "alerta": 1,
  "link": "https://www.roblox.com/pt",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "GTA RP (FiveM)",
  "selo": "verificado",
  "servidor": "Sim, servidores da comunidade BR",
  "ping": "Depende da cidade escolhida",
  "pico": "Noite, 20h à 1h",
  "comunidade": "Sim, Discords grandes",
  "solo": "Não, é roleplay com outros",
  "veredito": "✅ Vale jogar online: cidades BR lotadas à noite.",
  "alerta": 0,
  "link": "https://fivem.net/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Tibia",
  "selo": "verificado",
  "servidor": "Sim, América do Sul (São Paulo)",
  "ping": "10 a 25 ms",
  "pico": "19h às 23h",
  "comunidade": "Sim, BR enorme há décadas",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: mundos locais e ping baixo.",
  "alerta": 0,
  "link": "https://www.tibia.com/news/?lang=pt",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Rocket League",
  "selo": "verificado",
  "servidor": "Sim, América do Sul (São Paulo)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR presente",
  "solo": "Dá pra treinar sozinho",
  "veredito": "✅ Vale jogar online: região sul-americana própria.",
  "alerta": 0,
  "link": "https://www.rocketleague.com/pt-br",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Rainbow Six Siege",
  "selo": "verificado",
  "servidor": "Sim, Brasil (São Paulo)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR grande",
  "solo": "Não, é em time",
  "veredito": "✅ Vale jogar online: data center no Brasil.",
  "alerta": 0,
  "link": "https://www.ubisoft.com/pt-br/game/rainbow-six/siege",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Overwatch 2",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Não, é em time",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://overwatch.blizzard.com/pt-br/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Path of Exile",
  "selo": "verificado",
  "servidor": "Sim, São Paulo",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: gateway em São Paulo.",
  "alerta": 0,
  "link": "https://www.pathofexile.com/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Lost Ark",
  "selo": "verificado",
  "servidor": "Sim, América do Sul (Kazeros)",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://www.playlostark.com/pt-br",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "New World",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR presente",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: região sul-americana.",
  "alerta": 0,
  "link": "https://www.newworld.com/pt-br",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Dead by Daylight",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Não, é em partida com outros",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://deadbydaylight.com/pt-br/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Warzone",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR grande",
  "solo": "Sim, tem modo solo",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://www.callofduty.com/pt/br/warzone",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "eFootball",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR grande",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://www.konami.com/efootball/pt-br/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Brawl Stars",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR enorme",
  "solo": "Sim, tem modo solo",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://supercell.com/pt/games/brawlstars/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Clash Royale",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR enorme",
  "solo": "Sim, partida 1x1",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://supercell.com/pt/games/clashroyale/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Minecraft",
  "selo": "verificado",
  "servidor": "Sim, servidores da comunidade BR",
  "ping": "Depende do servidor escolhido",
  "pico": "Noite",
  "comunidade": "Sim, comunidade BR enorme",
  "solo": "Sim, dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: muitos servidores BR pra escolher.",
  "alerta": 0,
  "link": "https://www.minecraft.net/pt-br",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Rust",
  "selo": "verificado",
  "servidor": "Sim, servidores da comunidade BR",
  "ping": "Depende do servidor escolhido",
  "pico": "Noite",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: servidores BR da comunidade.",
  "alerta": 0,
  "link": "https://rust.facepunch.com/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "ARK: Survival Evolved",
  "selo": "verificado",
  "servidor": "Sim, servidores da comunidade BR",
  "ping": "Depende do servidor escolhido",
  "pico": "Noite",
  "comunidade": "Sim, comunidade BR ativa",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: servidores BR da comunidade.",
  "alerta": 0,
  "link": "https://survivetheark.com/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "DayZ",
  "selo": "verificado",
  "servidor": "Sim, servidores da comunidade BR",
  "ping": "Depende do servidor escolhido",
  "pico": "Noite",
  "comunidade": "Sim, comunidade BR presente",
  "solo": "Dá pra jogar sozinho",
  "veredito": "✅ Vale jogar online: servidores BR da comunidade.",
  "alerta": 0,
  "link": "https://dayz.com/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Among Us",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR grande",
  "solo": "Não, é em grupo",
  "veredito": "✅ Vale jogar online: região sul-americana.",
  "alerta": 0,
  "link": "https://www.innersloth.com/games/among-us/",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 },
 {
  "nome": "Fall Guys",
  "selo": "verificado",
  "servidor": "Sim, América do Sul",
  "ping": "Conferindo",
  "pico": "Conferindo",
  "comunidade": "Sim, comunidade BR presente",
  "solo": "Sim, tem modo solo",
  "veredito": "✅ Vale jogar online: servidor sul-americano.",
  "alerta": 0,
  "link": "https://www.fallguys.com/pt-BR",
  "fonte": "Dados conferidos em 24/12/2026",
  "fonteUrl": "",
  "comoEntrar": "Entra pelo menu do jogo e escolhe a região América do Sul/Brasil se ele perguntar."
 }
];

function slug(nome) {
  return String(nome || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
function esc(t) {
  return String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const ORIGEM_OFICIAL = "https://douglassvieira.github.io";
function json(obj, status = 200, request = null) {
  const origem = request ? (request.headers.get("origin") || "") : "";
  const headers = { "content-type": "application/json; charset=utf-8",
    "access-control-allow-headers": "content-type,x-admin-key",
    "access-control-allow-methods": "GET,POST,OPTIONS", "vary": "Origin" };
  if (origem === ORIGEM_OFICIAL) headers["access-control-allow-origin"] = origem;
  return new Response(JSON.stringify(obj), { status, headers });
}
function timingSafeEqual(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length || !b) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function hashTexto(t) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t)));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function garantirTabelas(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS games (
    slug TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'conferindo',
    servidor TEXT DEFAULT 'Conferindo', ping TEXT DEFAULT 'Conferindo', pico TEXT DEFAULT 'Conferindo',
    comunidade TEXT DEFAULT 'Conferindo', solo TEXT DEFAULT 'Conferindo', veredito TEXT DEFAULT '',
    alerta INTEGER DEFAULT 0, link TEXT DEFAULT '', fonte TEXT DEFAULT '',
    selo TEXT DEFAULT 'conferindo', fonte_url TEXT DEFAULT '', como_entrar TEXT DEFAULT '',
    pedidos INTEGER DEFAULT 1, checked_at TEXT DEFAULT '', created_at TEXT DEFAULT '')`).run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS rate_limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, window_start INTEGER NOT NULL, blocked_until INTEGER NOT NULL DEFAULT 0)").run();
  for (const j of SEMENTE) {
    await env.DB.prepare(`INSERT OR IGNORE INTO games
      (slug,name,status,servidor,ping,pico,comunidade,solo,veredito,alerta,link,fonte,selo,fonte_url,como_entrar,pedidos,checked_at,created_at)
      VALUES (?1,?2,'aprovado',?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,1,'2026-12-26','2026-12-26')`)
      .bind(slug(j.nome), j.nome, j.servidor, j.ping, j.pico, j.comunidade, j.solo, j.veredito, j.alerta, j.link, j.fonte, j.selo, j.fonteUrl, j.comoEntrar).run();
  }
}

// Anti-spam: limite por janela, IP guardado só como hash.
async function limite(env, chave, max, janelaMs) {
  const agora = Date.now();
  const row = await env.DB.prepare("SELECT n, window_start FROM rate_limits WHERE k=?1").bind(chave).first();
  if (!row || agora - row.window_start >= janelaMs) {
    await env.DB.prepare("INSERT INTO rate_limits(k,n,window_start,blocked_until) VALUES(?1,1,?2,0) ON CONFLICT(k) DO UPDATE SET n=1, window_start=?2")
      .bind(chave, agora).run();
    return true;
  }
  if (row.n >= max) return false;
  await env.DB.prepare("UPDATE rate_limits SET n=?2 WHERE k=?1").bind(chave, row.n + 1).run();
  return true;
}

function publico(j) {
  // Público nunca vê dado aguardando aprovação: só aprovado sai com dados,
  // conferindo sai só com o nome.
  if (j.status !== "aprovado") return { nome: j.name, status: "conferindo" };
  return {
    nome: j.name, status: "aprovado", servidor: j.servidor, ping: j.ping, pico: j.pico,
    comunidade: j.comunidade, solo: j.solo, veredito: j.veredito, alerta: !!j.alerta,
    link: j.link, fonte: j.fonte, selo: j.selo || "conferindo",
    fonteUrl: j.fonte_url || "", comoEntrar: j.como_entrar || "", conferido_em: j.checked_at,
  };
}

async function pedirJogo(env, request, nomeBruto) {
  const nome = String(nomeBruto || "").trim().slice(0, 80);
  if (nome.length < 2) return json({ erro: "Escreve o nome do jogo." }, 400, request);
  const ip = request.headers.get("cf-connecting-ip") || "sem-ip";
  const chave = "pedir:" + (await hashTexto(ip)).slice(0, 24);
  if (!(await limite(env, chave, 5, 60 * 60 * 1000)))
    return json({ erro: "Muitos pedidos agora. Tenta de novo daqui a pouco." }, 429, request);
  const s = slug(nome);
  const existe = await env.DB.prepare("SELECT * FROM games WHERE slug=?1").bind(s).first();
  if (existe) {
    // Anti-repetição: pedido repetido agrupa no mesmo jogo, não cria card novo.
    await env.DB.prepare("UPDATE games SET pedidos=pedidos+1 WHERE slug=?1").bind(s).run();
    return json({ jogo: publico(existe), ja_existia: true }, 200, request);
  }
  const hoje = new Date().toISOString().slice(0, 10);
  await env.DB.prepare("INSERT INTO games (slug,name,status,created_at) VALUES (?1,?2,'conferindo',?3)")
    .bind(s, nome, hoje).run();
  return json({ jogo: { nome, status: "conferindo" }, ja_existia: false }, 200, request);
}

// ---------- Pesquisador ----------
// Só preenche o que fonte oficial prova. Sem prova: fica "Conferindo".
// Ping nunca é inventado: só faixa quando a fonte oficial diz a região do
// servidor, sempre marcada como estimativa.
async function pesquisarJogo(env, jogo, fetchFn) {
  const buscar = fetchFn || fetch;
  const achado = {
    servidor: CONFERINDO, ping: CONFERINDO, pico: CONFERINDO,
    comunidade: CONFERINDO, solo: CONFERINDO, veredito: "", alerta: 0,
    link: "", fonte: "",
  };
  let provouAlgo = false;
  try {
    const r = await buscar("https://store.steampowered.com/api/storesearch/?term=" +
      encodeURIComponent(jogo.name) + "&l=brazilian&cc=BR");
    if (!r.ok) return null; // bloqueado/sem resposta: continua conferindo
    const dados = await r.json();
    const item = (dados.items || []).find((i) => slug(i.name) === jogo.slug) || (dados.items || [])[0];
    if (!item) return null; // não achou na Steam: continua conferindo, nunca "não tem"
    const rd = await buscar("https://store.steampowered.com/api/appdetails?appids=" + item.id + "&l=brazilian&cc=BR");
    if (!rd.ok) return null;
    const det = (await rd.json())[String(item.id)];
    if (!det || !det.success) return null;
    const d = det.data;
    achado.link = "https://store.steampowered.com/app/" + item.id + "/";
    achado.fonte = "Steam oficial, conferido em " + new Date().toISOString().slice(0, 10);
    const cats = (d.categories || []).map((c) => c.description || "");
    const temMulti = cats.some((c) => /multijogador|multiplayer|online|cooperativo|co-op/i.test(c));
    const temSolo = cats.some((c) => /um jogador|single-player/i.test(c));
    if (temSolo && temMulti) { achado.solo = "Sim, tem modo sozinho e online"; provouAlgo = true; }
    else if (temSolo) { achado.solo = "Sim, dá pra jogar sozinho"; provouAlgo = true; }
    else if (temMulti) { achado.solo = "Precisa de gente online"; provouAlgo = true; }
    const idiomas = String(d.supported_languages || "");
    if (/português|portuguese/i.test(idiomas)) {
      achado.comunidade = "Jogo tem português (comunidade BR: conferindo)";
      provouAlgo = true;
    }
    // Servidor BR só se a descrição oficial disser. Ping: só estimativa por
    // região comprovada, nunca número solto.
    const texto = String(d.detailed_description || "") + " " + String(d.short_description || "");
    if (/servidor(es)? (no|em) (brasil|são paulo)|brazilian server|server(s)? in (brazil|sao paulo)/i.test(texto)) {
      achado.servidor = "Sim, servidor no Brasil (fonte oficial)";
      achado.ping = "Baixo no Brasil (estimativa, varia por cidade)";
      provouAlgo = true;
    } else if (/south america|américa do sul/i.test(texto)) {
      achado.servidor = "Servidor na América do Sul (fonte oficial)";
      achado.ping = "Médio (estimativa, varia por cidade)";
      provouAlgo = true;
    }
    achado.veredito = "⏳ Conferindo servidor BR, ping e comunidade. Sem achismo.";
  } catch (e) {
    return null; // erro de rede: continua conferindo
  }
  if (!provouAlgo) return null;
  const hoje = new Date().toISOString().slice(0, 10);
  await env.DB.prepare(`UPDATE games SET status='aguardando', servidor=?2, ping=?3, pico=?4,
    comunidade=?5, solo=?6, veredito=?7, alerta=?8, link=?9, fonte=?10, checked_at=?11
    WHERE slug=?1`)
    .bind(jogo.slug, achado.servidor, achado.ping, achado.pico, achado.comunidade,
      achado.solo, achado.veredito, achado.alerta, achado.link, achado.fonte, hoje).run();
  return achado;
}

async function rodarPesquisador(env, fetchFn) {
  await garantirTabelas(env);
  const fila = await env.DB.prepare(
    "SELECT * FROM games WHERE status='conferindo' ORDER BY pedidos DESC, created_at ASC LIMIT 10").all();
  let conferidos = 0;
  for (const jogo of fila.results || []) {
    if (await pesquisarJogo(env, jogo, fetchFn)) conferidos++;
  }
  return { fila: (fila.results || []).length, conferidos };
}

// ---------- Painel do Douglas ----------
async function loginPainel(env, request, senha) {
  const ip = request.headers.get("cf-connecting-ip") || "sem-ip";
  const chave = "login:" + (await hashTexto(ip)).slice(0, 24);
  const agora = Date.now();
  const row = await env.DB.prepare("SELECT n, blocked_until FROM rate_limits WHERE k=?1").bind(chave).first();
  if (row && row.blocked_until > agora) return { ok: false, erro: "Muitas tentativas. Espera 15 minutos." };
  if (!env.ADMIN_KEY || !timingSafeEqual(senha, env.ADMIN_KEY)) {
    const n = (row ? row.n : 0) + 1;
    const bloqueadoAte = n >= 5 ? agora + 15 * 60 * 1000 : 0;
    await env.DB.prepare("INSERT INTO rate_limits(k,n,window_start,blocked_until) VALUES(?1,?2,?3,?4) ON CONFLICT(k) DO UPDATE SET n=?2, blocked_until=?4")
      .bind(chave, bloqueadoAte ? 0 : n, agora, bloqueadoAte).run();
    return { ok: false, erro: bloqueadoAte ? "Muitas tentativas. Espera 15 minutos." : "Senha errada." };
  }
  await env.DB.prepare("DELETE FROM rate_limits WHERE k=?1").bind(chave).run();
  return { ok: true };
}

function paginaPainel() {
  return new Response(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Painel — Tem BR jogando?</title>
<style>body{background:#0d1117;color:#f0f6fc;font-family:system-ui,sans-serif;padding:20px 16px;max-width:560px;margin:0 auto}
input,textarea{width:100%;font-size:1.1rem;padding:16px;border-radius:12px;border:2px solid #30363d;background:#161b22;color:#f0f6fc;margin:8px 0;box-sizing:border-box}
button{display:block;width:100%;font-size:1.15rem;font-weight:700;padding:16px;border:0;border-radius:12px;background:#238636;color:#fff;margin:8px 0;cursor:pointer}
.card{background:#161b22;border:1px solid #30363d;border-radius:14px;padding:16px;margin:14px 0}
label{color:#c9d1d9;font-size:.95rem}</style></head><body>
<h1>Painel — Tem BR jogando?</h1>
<div id="login"><label>Senha do painel</label><input type="password" id="senha">
<button id="entrar" type="button">Entrar</button><p id="msg"></p></div>
<div id="lista" hidden></div>
<script>
var senha="";
function el(id){return document.getElementById(id)}
el('entrar').addEventListener('click',function(){
 senha=el('senha').value;
 fetch('/admin/fila',{headers:{'x-admin-key':senha}}).then(function(r){return r.json()}).then(function(d){
  if(d.erro){el('msg').textContent=d.erro;return;}
  el('login').hidden=true;el('lista').hidden=false;mostrar(d.jogos);
 });
});
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function campo(rotulo,id,valor){return '<label>'+rotulo+'</label><input id="'+id+'" value="'+String(valor||'').replace(/"/g,'&quot;')+'">'}
function mostrar(jogos){
 if(!jogos.length){el('lista').innerHTML='<p>Nada aguardando. 🎉</p>';return;}
 el('lista').innerHTML=jogos.map(function(j,i){
  return '<div class="card"><h2>'+esc(j.name)+'</h2><p>Status: '+esc(j.status)+' · pedidos: '+j.pedidos+'</p>'+
  campo('Servidor','s'+i,j.servidor)+campo('Ping (estimativa)','p'+i,j.ping)+
  campo('Horário que lota','h'+i,j.pico)+campo('Comunidade BR','c'+i,j.comunidade)+
  campo('Jogar sozinho','o'+i,j.solo)+campo('Veredito','v'+i,j.veredito)+
  campo('Link oficial','l'+i,j.link)+campo('Fonte','f'+i,j.fonte)+
  campo('Selo (verificado, conferindo ou sem-br)','e'+i,j.selo)+campo('URL da fonte','u'+i,j.fonte_url)+
  campo('Como entrar no servidor BR','m'+i,j.como_entrar)+
  '<button type="button" data-aprovar="'+j.slug+'" data-i="'+i+'">✅ Aprovar e publicar</button>'+
  '<button type="button" data-recusar="'+j.slug+'" style="background:#21262d">Voltar pra conferindo</button></div>';
 }).join('');
 el('lista').querySelectorAll('[data-aprovar]').forEach(function(b){b.addEventListener('click',function(){
  var i=b.getAttribute('data-i');
  fetch('/admin/aprovar',{method:'POST',headers:{'content-type':'application/json','x-admin-key':senha},
   body:JSON.stringify({slug:b.getAttribute('data-aprovar'),servidor:el('s'+i).value,ping:el('p'+i).value,
   pico:el('h'+i).value,comunidade:el('c'+i).value,solo:el('o'+i).value,veredito:el('v'+i).value,
   link:el('l'+i).value,fonte:el('f'+i).value,selo:el('e'+i).value,fonteUrl:el('u'+i).value,comoEntrar:el('m'+i).value})}).then(function(){location.reload()});
 })});
 el('lista').querySelectorAll('[data-recusar]').forEach(function(b){b.addEventListener('click',function(){
  fetch('/admin/recusar',{method:'POST',headers:{'content-type':'application/json','x-admin-key':senha},
   body:JSON.stringify({slug:b.getAttribute('data-recusar')})}).then(function(){location.reload()});
 })});
}
</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(rodarPesquisador(env));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return json({ ok: true }, 200, request);
    await garantirTabelas(env);

    if (url.pathname === "/" ) return json({ ferramenta: "Tem BR jogando?", versao: VERSAO, criado_por: "DouglasSVieira" }, 200, request);

    if (url.pathname === "/jogos") {
      const r = await env.DB.prepare(
        "SELECT * FROM games ORDER BY (status='aprovado') DESC, pedidos DESC, name ASC LIMIT 200").all();
      return json({ jogos: (r.results || []).map(publico) }, 200, request);
    }

    if (url.pathname === "/buscar" || url.pathname === "/pedir") {
      let nome = url.searchParams.get("q") || "";
      if (request.method === "POST") {
        try { nome = (await request.json()).nome || nome; } catch (e) {}
      }
      // Busca de jogo já aprovado não conta como pedido nem gasta limite.
      const existe = await env.DB.prepare("SELECT * FROM games WHERE slug=?1").bind(slug(nome)).first();
      if (existe && existe.status === "aprovado") return json({ jogo: publico(existe), ja_existia: true }, 200, request);
      return pedirJogo(env, request, nome);
    }

    if (url.pathname === "/painel") return paginaPainel();

    if (url.pathname.startsWith("/admin/")) {
      const senha = request.headers.get("x-admin-key") || "";
      const login = await loginPainel(env, request, senha);
      if (!login.ok) return json({ erro: login.erro }, 401, request);

      if (url.pathname === "/admin/fila") {
        const r = await env.DB.prepare(
          "SELECT * FROM games WHERE status!='aprovado' ORDER BY pedidos DESC, created_at ASC LIMIT 50").all();
        return json({ jogos: r.results || [] }, 200, request);
      }
      if (url.pathname === "/admin/pesquisar" && request.method === "POST") {
        return json(await rodarPesquisador(env), 200, request);
      }
      if ((url.pathname === "/admin/aprovar" || url.pathname === "/admin/recusar") && request.method === "POST") {
        let corpo = {};
        try { corpo = await request.json(); } catch (e) {}
        const s = slug(corpo.slug || "");
        if (!s) return json({ erro: "Jogo não informado." }, 400, request);
        if (url.pathname === "/admin/recusar") {
          await env.DB.prepare("UPDATE games SET status='conferindo' WHERE slug=?1").bind(s).run();
          return json({ ok: true, status: "conferindo" }, 200, request);
        }
        const hoje = new Date().toISOString().slice(0, 10);
        const corta = (v, n) => String(v == null ? CONFERINDO : v).slice(0, n);
        const selo = ["verificado", "conferindo", "sem-br"].includes(corpo.selo) ? corpo.selo : "conferindo";
        await env.DB.prepare(`UPDATE games SET status='aprovado', servidor=?2, ping=?3, pico=?4,
          comunidade=?5, solo=?6, veredito=?7, link=?8, fonte=?9, selo=?10, fonte_url=?11,
          como_entrar=?12, checked_at=?13 WHERE slug=?1`)
          .bind(s, corta(corpo.servidor, 160), corta(corpo.ping, 160), corta(corpo.pico, 160),
            corta(corpo.comunidade, 200), corta(corpo.solo, 160), corta(corpo.veredito, 400),
            corta(corpo.link, 300), corta(corpo.fonte, 300), selo,
            corta(corpo.fonteUrl, 300), corta(corpo.comoEntrar, 400), hoje).run();
        return json({ ok: true, status: "aprovado" }, 200, request);
      }
      return json({ erro: "Não achei isso." }, 404, request);
    }

    return json({ erro: "Não achei isso." }, 404, request);
  },
};

// Exportado só pro teste local.
export const _teste = { slug, publico, rodarPesquisador, pesquisarJogo, garantirTabelas };
