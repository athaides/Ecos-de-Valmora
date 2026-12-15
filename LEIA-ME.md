# Ecos de Valmora

RPG 2D de aventura em pixel art para navegador, inspirado na exploração do Kaetram, mas pensado para iniciantes: um botão para atacar, clique para andar, seta dourada apontando o próximo objetivo e tutorial de 7 passos.

Toda a arte (personagens, monstros, árvores, casas, ícones) é desenhada por código. O jogo não depende de nenhuma imagem externa.

## Como jogar no Windows

**Jeito mais simples (sem instalar nada):**

1. Extraia o `.zip` em uma pasta.
2. Dê dois cliques em `index.html`. Ele abre no Chrome, Edge ou Firefox.
3. Pronto. O progresso é salvo automaticamente no navegador.

Sem internet, o jogo funciona igual; só as fontes trocam por fontes do sistema.

**Para editar o código:** os arquivos fonte ficam em `src/`. Depois de mexer, gere o `index.html` de novo:

1. Instale o Node.js (versão 18 ou mais nova): https://nodejs.org
2. Abra o Prompt de Comando na pasta do projeto.
3. Rode: `node build.js`

Não há dependências para instalar (`npm install` não é necessário).

## Controles

| Ação | Teclado / mouse | Celular |
|---|---|---|
| Andar | W A S D, setas ou clique no chão | Controle redondo à esquerda |
| Atacar | Espaço ou clique no monstro | Botão Atacar ou toque no monstro |
| Interagir (falar, colher, abrir, ler) | E ou clique | Botão Interagir ou toque |
| Poção | 1 | Botão Poção |
| Mochila / equipamentos | I | Botão Mochila |
| Missões | Q | Botão Missões |
| Minimapa | M | botão "–" no painel |
| Trocar alvo | Tab | toque em outro monstro |
| Fechar / opções | Esc | botão Opções |

## Estrutura

```
valmora/
├── index.html          ← jogo completo em um arquivo (gerado pelo build)
├── build.js            ← junta os módulos de src/ no index.html
├── LEIA-ME.md
└── src/
    ├── template.html   ← estrutura do HUD, janelas e telas
    ├── style.css       ← interface e responsividade
    └── js/
        ├── 01-core.js      constantes, utilidades, sons sintetizados
        ├── 00-loader.js    tela de carregamento e fundo animado da tela inicial
        ├── 02-sprites.js   toda a pixel art gerada por código
        ├── 03-map.js       mundo, tiles, colisão, regiões, A*
        ├── 04-data.js      itens, monstros, NPCs, missões, lojas (balanceamento)
        ├── 03c-bosque.js   Bosque do Orvalho
        ├── 03d-casas.js    cômodos das casas, portas e móveis
        ├── 05b-escavacao.js pontos de escavação
        ├── 05-logic.js     herói, IA dos monstros, combate, inventário, missões, tutorial
        ├── 06-render.js    câmera, profundidade, efeitos, escuridão da caverna, seta
        ├── 07-ui.js        HUD, mochila, diário, loja, diálogos, opções
        ├── 07b-creator.js  criador de personagem e "Mudar visual"
        ├── net.js          preparação para multiplayer (documentação do protocolo)
        └── 08-game.js      entrada, salvamento, tela inicial, laço principal
```

Para equilibrar o jogo (vida, dano, XP, preços, recompensas), mexa só em `src/js/04-data.js`.

## O que está pronto

- Mundo 128×96 tiles com 5 regiões conectadas: Vila Alvorada (segura), Floresta Musgosa, Campos Dourados, Caverna Sussurrante (com escuridão e cristais luminosos) e Ruínas de Ossário. Rio com pontes, lago, acampamento goblin, colunas e arena do chefe.
- Movimento por teclado, clique (com busca de caminho A*) e joystick no celular. Colisão com árvores, pedras, casas, cercas, água e paredes.
- Combate com um botão: alvo, ataque automático no alcance, números de dano, críticos, barra de vida, nível colorido por perigo.
- 8 tipos de monstro: Slime, Slime Azul, Lobo, Goblin, Grunk (elite), Aranha Gigante, Esqueleto e o chefe Guardião Petrificado, que avisa o golpe no chão com um círculo vermelho.
- IA simples: patrulha, persegue, ataca, desiste e volta para casa. Monstros não entram na vila.
- Espada (perto), cajado (orbe mágico) e arco (flechas) com alcances diferentes.
- Níveis, XP, vida, ataque, defesa, ouro. Recuperação de vida fora de combate (mais rápida na vila) e poções.
- Inventário de 20 espaços, equipar/desequipar (arma, armadura, capacete), requisito de nível, visual do herói muda com a armadura e o capacete.
- 5 NPCs, 2 lojas (comprar e vender), 4 baús, ervas e cristais coletáveis, placas.
- 6 missões encadeadas com progresso, recompensa e marcador (! e ? na cabeça dos NPCs e seta dourada).
- Tutorial de 7 passos, uma instrução por vez, pulável e religável em Opções.
- Salvamento automático em LocalStorage (a cada 8 s, ao trocar de aba e ao fechar). Saves corrompidos ou incompletos são corrigidos sem quebrar o jogo.
- Interface responsiva para celular, painéis recolhíveis, minimapa.

## Testes realizados

Testado em Chromium (navegador headless), desktop 1280×760 e celular 390×800:

- Sem erros de JavaScript no console.
- Todos os NPCs, monstros, ervas e baús são alcançáveis a partir da vila (verificado com A*).
- Ciclo completo: andar → falar com Bento → equipar espada → derrotar slime → pegar ouro e item → subir de nível → salvar → recarregar a página → continuar com tudo igual.
- Clique para andar, clique em NPC, coleta de 5 ervas e entrega, compra e venda na loja, baú, item com nível insuficiente recusado.
- Morte e renascimento na vila (perde 10% do ouro, mantém itens).
- As 6 missões concluídas em sequência; golpe do chefe causando dano.
- Save corrompido e save inválido carregam com valores padrão.
- Cerca de 3,5 ms por quadro mesmo sem aceleração de vídeo.

## O que ainda não existe

- **Multiplayer:** não implementado. O jogo é individual; não há jogadores nem chat falsos. O arquivo `src/js/net.js` descreve o protocolo de um servidor autoritativo (Node.js + WebSocket) para uma próxima etapa. Nessa etapa o servidor, e não o navegador, precisa calcular dano, XP, drops, compras e missões.
- Contas e salvamento em servidor (o save fica só no navegador usado).
- Música de fundo (há apenas efeitos sonoros sintetizados).
- Casas sem interior.
- Problema conhecido: se o navegador bloquear o LocalStorage (modo anônimo de alguns navegadores), o jogo funciona mas não salva.

## Herói personalizável (pastas assets/heroi_base/)

O herói é montado em camadas a partir dos bonecos base (menino e menina) da CraftPix, com as peças enviadas pelo usuário por cima.

- **Criador de personagem:** corpo (menino ou menina), cor da pele (6), cor dos olhos (5) e cabelo (masculino ou feminino). A roupa é sempre a enviada: camiseta, calça e bota.
- **Peças (pasta assets/heroi_base/pecas/):** `Walk_camiseta.png`, `Walk_calca.png`, `Walk_bota.png`, `Walk_cabelo_masculino.png` e `Walk_cabelo_feminino.png`, com quadros de 64×64, 6 quadros e 4 direções. Elas foram reconstruídas das imagens do PDF de referência, alinhadas pelo boneco "andando desarmado", que existe em PNG original.
- A referência só tem a animação de andar. Nas outras poses (parado, ataque, dano, corrida), o jogo usa o quadro de andar mais parecido, recortado no contorno do corpo, e completa o resto com as cores das peças. Na morte, depois que o boneco cai, só as cores são usadas. O cabelo fica preso à cabeça em todas as animações.
- **Para ficar perfeito:** troque esses 5 arquivos pelos PNGs originais do pacote (mesmo formato) e, se tiver, acrescente as folhas das outras animações.
- Armadura, capacete, botas, escudo e arma continuam mudando o boneco como antes: a armadura cobre a camiseta, as botas de item trocam a bota e o capacete esconde o cabelo.
- Para ajustar as cores dos equipamentos, edite `ARMOR_LOOKS`, `HELMET_LOOKS`, `BOOT_LOOKS`, `SHIELD_LOOKS`, `WEAPON_LOOKS` e `PECA_CORES` em `src/js/02d-hero-sheet.js`.

## Texturas do chão (pasta assets/texturas/)

- `texturas.png` é um atlas de quadrados 16×16 recortados da imagem de referência de texturas: grama, grama mais escura (floresta), grama com flores, trilha, areia, água, plantação, terra, calçamento de pedra e tábuas de madeira (pontes e chão das casas).
- Cada tile do mapa escolhe uma variação pela posição, e as variações foram igualadas no tom para não formar um xadrez. Nas bordas da trilha, a grama vizinha invade um pouco, com os pixels da própria textura.
- O que não tem textura na imagem (neve, gelo, pântano, caverna, rocha, areia vermelha) continua com o desenho antigo.
- Para trocar, substitua os quadrados do `texturas.png` mantendo as posições (a lista está em `TEX_IDX`, em `src/js/02t-texturas.js`) e rode `node build.js`.

## Entrar nas casas

- Dá para entrar em 10 casas: a cabana da Ondina (Bosque do Orvalho), a casa com varanda da Vila Alvorada e as 8 casas da Cidadela de Aurélia. Chegue na porta e aperte **E** (ou clique na porta). Para sair, é só andar pela porta de baixo do cômodo.
- A tela escurece rapidinho na entrada e na saída. Lá dentro, o resto do mapa fica preto e o minimapa marca a porta da casa.
- Cada casa tem móveis (camas, mesas, estantes, lareira acesa, caldeirão borbulhando, janelas, quadros, tapetes, barris, caixotes e vasos) e um morador. A casa da vila tem um baú.
- Os cômodos ficam numa área do mapa que antes era mar (sudeste), longe de tudo, e são zonas seguras.
- Os modelos de cômodo e os móveis ficam em `src/js/03d-casas.js` (`CASA_MODELOS` e `movelSprite`). Para mudar uma casa, troque os móveis da lista. Para pôr porta em outra casa, acrescente em `Casas.casas()`. Toda a arte dos móveis foi desenhada para este jogo.

## Bosque do Orvalho (região nova)

- Floresta calma a sudoeste, onde antes era mar. Para chegar, siga a trilha que sai da clareira sul da Floresta Musgosa e vai para baixo.
- Tem uma clareira de flores, um riacho com ponte, o Lago do Orvalho com uma fogueira, a cabana da herbalista Ondina e um círculo de pedras com um baú.
- Há 10 ervas-de-orvalho para colher, pontos de escavação e só alguns slimes nas bordas (níveis 1 a 3).
- Para mudar o desenho do bosque, as clareiras, as placas ou os monstros, edite `src/js/03c-bosque.js`.

## Pontos de escavação (pasta assets/escavacao/)

- Montinhos de terra revirada, com um broto balançando e um brilho dourado, aparecem de tempos em tempos perto do herói, sempre fora da vila e da Cidadela. Chegue perto e aperte **E** (ou clique) para cavar.
- O prêmio pode ser ouro, erva, poção, cristal, osso, pergaminho ou, raramente, um pote de ouro ou um lingote. O ouro aumenta com o nível do herói.
- `ponto_escavacao.png` tem 5 quadros de 16×16: os 4 primeiros são o montinho animado e o último é o buraco depois de cavar. `ponto_escavacao_previa.gif` é só uma prévia da animação. A arte foi feita para este jogo.
- Quantidade, intervalo e duração ficam em `DIG` e os prêmios em `digLoot()`, no arquivo `src/js/05b-escavacao.js`.

## Tela de carregamento e tela inicial (pasta assets/fundos/)

- Ao abrir o jogo aparece uma tela de carregamento com barra de progresso, que conta as imagens do jogo.
- O fundo das duas telas usa as 8 paisagens do pacote de fundos da CraftPix. Cada uma aproxima devagar por 9 segundos e esmaece para a próxima. Nas paisagens que vêm em camadas, as camadas da frente aproximam mais rápido que as do fundo, o que dá profundidade.
- Os arquivos são `fN_cK.png` (N = paisagem, K = camada, de trás para frente). Para trocar uma paisagem, substitua os PNGs mantendo os nomes e rode `node build.js`. A duração fica em `TitleBG.DUR` em `src/js/00-loader.js`.

## Imagens dos pacotes (pasta assets/)

Todos são pacotes gratuitos da CraftPix.net (licença: https://craftpix.net/file-licenses/). Pode usar no jogo, mas não revender ou distribuir as imagens soltas.

| Pasta | O que é | Pacote |
|---|---|---|
| `assets/heroi_base/menino`, `menina` | Herói em camadas (corpo, cabeça, espada) | Personagem base menino e menina (CraftPix) |
| `assets/fundos/` | Paisagens da tela inicial e do carregamento | Fundos de natureza (CraftPix) |
| `assets/monstros/slime1..3` | Slime, Slime Azul, Slime de Brasa | Free Slime Mobs |
| `assets/monstros/orc1..3` | Goblin, Orc Guerreiro, Grunk (chefe goblin) | Free Top-Down Orc |
| `assets/monstros/vampiro1..3` | Vampiro Errante, Vampira Sombria, Conde Sanguíneo | Free Vampire 4-Direction |
| `assets/cenario/` | Árvores, arbustos, pedras, cristais | Trees, Bushes, Rocks and Stones, Crystals |
| `assets/ui/` | Janela de pergaminho, faixa verde, painel de madeira | Basic Pixel Art UI for RPG |
| `assets/icones/` | Ícones de itens (nome do arquivo = id do item) | Armas de cavaleiro + UI for RPG |

Para trocar qualquer imagem, substitua o PNG mantendo o nome e o formato e rode `node build.js`. Se uma imagem faltar, o jogo usa o desenho feito em código no lugar.

Lobo, aranha, Guardião Petrificado (chefe), NPCs, casas e o chão continuam desenhados em código, porque não vieram nos pacotes.

## Ilha Esmeralda (mapa feito no Tiled)

O mundo agora tem 128×140 tiles. Ao sul da floresta da vila há uma praia e o **Cais do Sul**, que leva à **Ilha Esmeralda**, importada do mapa do Tiled (pacote "mapa_novo"):

- **Praia Esmeralda** (nível 5+): caranguejos e o Teo, o Náufrago (lojinha e missões).
- **Bosque Esmeralda** (nível 6+): raposas e javalis.
- **Planalto de Pedra** (nível 8+): goblins do penhasco e tocos vivos. Suba pela trepadeira a oeste.
- **Acampamento Bandido** (nível 10+): bandidos e o Capitão Bandido (chefe). Suba pelas trepadeiras a leste.

Missões novas: *Terra à vista* (Guardião Bento), *Pinças afiadas*, *Madeira para o barco* e *O Capitão Bandido* (Teo).

**Para editar a ilha:** abra `Tiled_map.tmx` no Tiled, salve, e rode no Prompt de Comando, dentro da pasta `valmora`:

```
pip install pillow
python ferramentas\importar_ilha.py "C:\caminho\para\mapa_novo"
node build.js
```

O importador recria as imagens em `assets/mapa/` e a colisão em `src/js/02i-ilha-dados.js`. Água, penhascos, troncos, barraca e fogueiras bloqueiam; as trepadeiras servem de escada.

## Mochila e itens novos

- A mochila usa as peças do pacote de interface: silhueta com 7 espaços (capacete, armadura, botas, escudo, arma, anel, amuleto) e 2 páginas de 20 itens.
- Itens novos: Maçã, Poção Azul, Pergaminho de Retorno (volta para a vila), Botas de Couro, Escudo de Ferro, Escudo Real, Anel de Safira, Amuleto de Rubi, Minério de Cobre, Minério Azul, Tábua de Madeira, Lingote de Prata, Lingote de Ouro e Safira Bruta.
- O botão de poção escolhe sozinho a menor cura que resolve.

## Terras do Leste (mapa maior)

O mundo cresceu para o leste (agora 236 × 140 tiles). A vila, a ilha e as missões antigas continuam no mesmo lugar, e saves antigos funcionam. O mapa completo está em `divulgacao/mapa_valmora.jpg`.

- **Como chegar:** da praia da vila, siga a **Estrada da Costa** para o leste. Ou fale com **Rui, o Cocheiro** (no sul da vila): por 40 de ouro ele leva você de carroça até a Cidadela, e de volta.
- **Cidadela de Aurélia** (zona segura): cidade murada com quatro portões, cortada por um rio, praça com fonte, Guilda, Empório Real e um altar de renascimento (se você cair no leste, volta aqui).
- **Jardins do Castelo** (zona segura): castelo de Aurélia com jardins de sebe e a Sábia Elowen.
- **Mata Profunda** (nível 12 a 14), **Desfiladeiro Rubro** (13 a 15, chefe Brakka), **Pântano Sombrio** (15 a 17, chefe Rainha do Charco), **Lago Gélido** (17 a 20, chefe final Senhor do Inverno) e **Campos de Aurélia** (11 e 12).
- **Novas missões (q11 a q16):** a Anciã Mirela manda você para a Cidadela depois de derrotar o Guardião. Lá, a Capitã Yara, o Arquimago Corvin e a Sábia Elowen dão as próximas.
- **Novos itens:** Espada Áurea, Lâmina Gélida, Armadura e Elmo de Aurélia, Botas de Ferro, Escudo Rubro, Anel Glacial, Elixir Real e quatro materiais.
- **Minimapa:** agora mostra a área em volta do herói.

Para mexer no desenho das novas terras: `src/js/03b-leste.js` (chão, prédios, monstros) e `src/js/02o-leste-arte.js` (castelo, torres e cores dos monstros novos, que reaproveitam as folhas de sprites já existentes com outra cor).

## Moradores e prédios da vila (pastas assets/moradores/ e assets/vila/)

Todos os NPCs agora usam o mesmo modelo de personagem dos pacotes, já vestidos e animados:

- **Guardião Bento**: guerreiro de espada, no portão norte.
- **Lia, a Herbalista**: moça de vestido verde, perto da Guilda.
- **Mestre Tobias, o Armeiro**: senhor de barba atrás do balcão, na porta da **ferraria** (NE da praça). Vende armas e armaduras.
- **Duna, a Mercadora**: vendedora debaixo do toldo da ferraria. Vende poções, maçãs e pergaminhos, e compra itens.
- **Mirela, a Maga**: maga de chapéu azul, na saída leste.
- **Teo, o Náufrago**: na praia da Ilha Esmeralda.

Figurantes (só enfeite, não conversam): dupla conversando na praça, leitor perto da Guilda, cliente na barraca e um lutador treinando em três bonecos no pátio de treino (SE).

Prédios importados do Tiled: **Guild Hall** (NO), **ferraria** com toldo, barris e carrinho (NE) e **casa de telhado vermelho** com caixotes (SO). Para refazer depois de mexer nos mapas do Tiled:
`python ferramentas/importar_predios.py <pasta com centro_da_vila, casa_e_mapa e substituir_casa_de_venda_da_vila>` e depois `node build.js`. A posição de cada prédio fica em `src/js/03-map.js` (linhas `predio('guilda', 51, 58)` etc.) e a de cada pessoa em `W.npcSpots`.

## Ícones dos itens (pasta assets/icones/)

Todos os itens e os botões da barra usam os ícones 16×16 do pacote "items". A tabela `ICONES` em `ferramentas/importar_icones.py` diz qual figura vai em cada item (`a7` = `item7.png` do items.zip, `b97` = `item_outdated97.png`). As poções vermelha e azul são a mesma garrafa do pacote com o líquido recolorido. Para trocar um ícone, mude o número na tabela e rode:
`python ferramentas/importar_icones.py <pasta do items.zip> <pasta do items_outdated.zip>` e depois `node build.js`.

## Ilustração das lojas (pasta assets/npc/)

Restam só as ilustrações `ilustra_*.png` (imagem no topo da janela da loja, em 3× o tamanho do mundo). Para trocar, mantenha os nomes e a proporção e rode `node build.js`.
