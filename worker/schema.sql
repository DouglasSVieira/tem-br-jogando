-- Tem BR jogando? — banco D1 do ajudante próprio (tem-br-jogando-ajudante)
-- Criado por DouglasSVieira — © 2026 DouglasSVieira, não copiar, revender ou repassar sem autorização
-- O Worker cria estas tabelas sozinho na primeira visita; este arquivo é só
-- pra conferência/backup do formato. Não precisa colar no D1 se o Worker já rodou.

CREATE TABLE IF NOT EXISTS games (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'conferindo', -- conferindo | aguardando | aprovado
  servidor TEXT DEFAULT 'Conferindo',
  ping TEXT DEFAULT 'Conferindo',
  pico TEXT DEFAULT 'Conferindo',
  comunidade TEXT DEFAULT 'Conferindo',
  solo TEXT DEFAULT 'Conferindo',
  veredito TEXT DEFAULT '',
  alerta INTEGER DEFAULT 0,
  link TEXT DEFAULT '',
  fonte TEXT DEFAULT '',
  selo TEXT DEFAULT 'conferindo', -- verificado | conferindo | sem-br
  fonte_url TEXT DEFAULT '',
  como_entrar TEXT DEFAULT '',
  pedidos INTEGER DEFAULT 1,
  checked_at TEXT DEFAULT '',
  created_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS rate_limits (
  k TEXT PRIMARY KEY, -- chave com hash do IP, nunca o IP cru
  n INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL DEFAULT 0
);
