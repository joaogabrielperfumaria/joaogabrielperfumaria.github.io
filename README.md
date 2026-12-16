# João Gabriel Gomes — Landing Page de Perfumaria

Boutique digital de perfumaria de nicho com catálogo a pronta entrega carregado
de `js/catalog.json`, curadoria de vídeos do canal, simulação de pagamento,
informações de entrega e atendimento pelo WhatsApp — em uma única experiência.

## Como rodar

É um site 100% estático, sem build e sem dependências. Basta servir a pasta
por qualquer servidor HTTP (módulos ES não funcionam abrindo o arquivo direto):

```bash
node .claude/serve.mjs
```

e abrir <http://127.0.0.1:8734>. Qualquer outro servidor estático também serve.

## Publicação

Hospede a pasta inteira em qualquer serviço de site estático — Netlify,
Vercel, Cloudflare Pages ou GitHub Pages (arraste a pasta ou aponte o repo).
Nada precisa ser compilado. Após publicar:

1. Defina a tag `<link rel="canonical">` em `index.html` com o domínio final.
2. Se quiser, gere `sitemap.xml`/`robots.txt` apontando para o domínio.

## Onde cada coisa é configurada

| O que | Onde |
|---|---|
| Número do WhatsApp e mensagens | [`js/config.js`](js/config.js) |
| Catálogo (itens disponíveis) | [`js/catalog.json`](js/catalog.json), gerado por [`scripts/sync-estoque.mjs`](scripts/sync-estoque.mjs) |
| Link do canal e do simulador | [`js/config.js`](js/config.js) |
| Vídeos em destaque | [`js/videos.js`](js/videos.js) |
| Desapegos (acervo pessoal) | [`js/desapegos.json`](js/desapegos.json), gerado por [`scripts/import-desapegos.py`](scripts/import-desapegos.py) a partir das planilhas Designer/Nicho (linhas com "Cliente" preenchido ficam de fora) |
| Fotos e pirâmide olfativa | [`js/fragrances.js`](js/fragrances.js) |
| Modalidades de envio e seguros | [`index.html`](index.html), seção "Entrega & Segurança" |

**O site não usa credenciais.** Quem as usa é o script de sync, que lê o
credenciais de produção (role somente leitura: SERVER, PORT, DATABASE, USER_ID, PASSWORD) do arquivo
`credenciais-producao.txt`, ignorado pelo git e
consulta o estoque numa transação somente leitura.

## Arquitetura

```
index.html         — estrutura semântica de todas as seções
css/styles.css     — design system (paleta mineral, Fraunces + Inter, reveals)
js/config.js       — contatos, fontes de dados e links
js/data.js         — junção dos itens em estoque com os perfis olfativos
js/fragrances.js   — perfil olfativo e foto de cada fragrância
js/videos.js       — curadoria editorial de vídeos (mantida manualmente)
js/app.js          — renderização, busca, filtros e microinterações
js/journey.js      — ficha interativa, navegação e evolução das notas
css/journey.css    — layout responsivo da ficha e animações
js/bottles.js      — contornos SVG do corpo e da tampa de cada frasco
js/ingredients.js  — gravuras das notas olfativas
assets/perfumes/   — fotos oficiais normalizadas (WebP 900×900)
.claude/serve.mjs  — servidor estático de desenvolvimento
```

### Fluxo de dados do catálogo

1. `node scripts/sync-estoque.mjs` consulta `products` + `stocks` (mesma junção
   do relatório `products-in-stock`), mantém só quem tem saldo disponível
   (`QuantityOnHand - ReservedQuantity > 0`) e grava `js/catalog.json` com
   campos públicos (marca, nome, volume, concentração, preço, "Disponível").
   Saldo, código e IDs internos nunca saem do banco. Se a consulta falhar,
   vier vazia, houver duplicidade, linha não interpretada ou queda > 50%, o
   catálogo anterior é preservado (`--force` aceita a queda; `--dry` só valida).
2. `loadCatalog()` lê `js/catalog.json` (sempre revalidando, sem cache de
   sessão) e junta o perfil de `fragrances.js` pelo `slug`. Sem catálogo, a
   página mostra uma mensagem clara.

### Perfil olfativo e fotos

O catálogo traz preço e disponibilidade. O perfil, a fonte e o caminho da foto
ficam em [`js/fragrances.js`](js/fragrances.js). O carregamento dá prioridade
ao perfil específico da concentração e depois procura pelo slug de marca e nome.

Regras que o arquivo segue, alinhadas ao briefing:

- Quando a marca divulga a pirâmide, usamos `notes` (saída/coração/fundo).
- Quando ela publica só uma lista de notas — caso da Initio — usamos
  `mainNotes`, em vez de forjar uma pirâmide que a marca não declarou.
- Percentuais de acordes **não** são exibidos: nenhuma marca oficial publica
  esses números, e estimá-los seria inventar dado.
- Campo ausente simplesmente não aparece na interface.

**Para um perfume novo no estoque:** rode o sync, abra o site com o console
aberto. Se faltar o perfil, o console informa exatamente qual chave criar
em `fragrances.js`. As fotos ficam em `assets/perfumes/` como WebP 900×900.

### Jornada olfativa

Abra `/#jornada-olfativa` ou clique em um produto. Os gestos horizontais e
as setas percorrem apenas os resultados da busca. Cada etapa destaca até
quatro notas em torno do frasco e mantém a lista completa no painel. O tempo
da animação é ilustrativo. Com movimento reduzido, as etapas são manuais.

Para animar uma tampa, adicione em `js/bottles.js` o nome da foto sem extensão
e os dois contornos em coordenadas de 120 × 120. Confira o encaixe se trocar
a foto. Sem contornos, a ficha mostra a foto inteira. Kits exibem o conteúdo.

### Vídeos

O feed do YouTube não permite leitura direta pelo navegador (CORS) e o
briefing pede curadoria editorial, não uma grade automática. A lista vive em
`js/videos.js` (ID + título + categoria + descrição); a thumbnail vem do
próprio YouTube. Evolução natural: um endpoint de servidor consultando a
YouTube Data API (a chave ficaria no servidor, nunca no frontend).

### Segurança

- Nenhuma credencial no frontend; o sync só faz SELECT em transação READ ONLY.
- Todo dado externo entra no DOM via `textContent` — nunca `innerHTML`.
- IDs de vídeo validados por regex antes de montar URLs.
- Links externos com `rel="noopener noreferrer"`; WhatsApp via
  `wa.me` + `encodeURIComponent`, sem dados do usuário na URL.

### Acessibilidade e performance

HTML semântico, navegação por teclado (diálogo nativo com foco contido e Esc),
`aria-live` nos resultados de busca, `prefers-reduced-motion` respeitado em
todas as animações, imagens `loading="lazy"`, fontes com `display=swap`,
zero dependências de JavaScript de terceiros.
