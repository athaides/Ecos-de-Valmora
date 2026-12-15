/* =========================================================
   net.js — PREPARAÇÃO PARA MULTIPLAYER (ainda NÃO implementado)

   Esta versão é single-player. Nada aqui simula outros
   jogadores: não existem jogadores falsos nem chat falso.

   Como o código foi organizado para o multiplayer futuro:
   - Todo o estado do mundo vive em `S` e `World` (05-logic.js / 03-map.js).
   - Ações do jogador passam por funções nomeadas (attackPressed,
     interactWith, buyItem, completeQuest, usePotion...). Num servidor
     autoritativo, essas funções viram MENSAGENS enviadas ao servidor,
     e o servidor devolve o resultado (dano, XP, itens, ouro).
   - O mapa é gerado de forma determinística (semente fixa), então
     cliente e servidor podem gerar o mesmo mundo.

   Protocolo sugerido (WebSocket, JSON):
     cliente → servidor: {t:'move', dx, dy} | {t:'path', x, y} | {t:'target', id}
                          {t:'interact', kind, id} | {t:'buy', item} | {t:'sell', slot}
                          {t:'equip', slot} | {t:'use', item} | {t:'chat', text}
     servidor → cliente: {t:'snapshot', players:[...], monsters:[...], time}
                          {t:'hit', from, to, dmg, crit} | {t:'xp', amount} | {t:'loot', ...}
                          {t:'quest', id, state, progress} | {t:'chat', from, text}
   Regras: o servidor calcula dano, XP, drops, compras e missões.
   O cliente apenas envia intenções e desenha o que o servidor manda.
   ========================================================= */
const Net = {
  mode: 'offline',          // 'offline' nesta versão
  connected: false,
  connect() { return false; }, // a implementar com Node.js + ws numa etapa futura
};
