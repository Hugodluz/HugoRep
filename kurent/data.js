/* =========================================================
   KURENT — site content & mock store data
   Edit this file to change products, prices, drops, links
   and athletes. No build step needed.
   ========================================================= */

window.KURENT_CONFIG = {
  currency: 'CVE',            // escudo cabo-verdiano: preços como 3.900 CVE
  locale: 'pt-PT',

  /* PRÉ-ENCOMENDA ----------------------------------------------------
     Como funciona: a pessoa escolhe as peças, envia o pedido (fica guardado),
     e a reserva só fica confirmada quando paga o sinal. Sem sinal dentro do
     prazo, a reserva é cancelada. Produzimos pelas reservas confirmadas.   */
  preorder: {
    open: true,                       // false fecha a pré-encomenda no site
    city: 'Praia, Santiago',          // única zona de venda e entrega
    depositPct: 50,                   // sinal em % do total (arredondado às centenas)
    depositHours: 48,                 // prazo para pagar o sinal
    maxPerItem: 3,                    // máximo de unidades por peça e tamanho
    deadline: '',                     // data de fecho, ex. '2027-01-31' (vazio = sem data)
    whatsapp: '',                     // número WhatsApp da Kurent, só dígitos com indicativo, ex. '2389XXXXXX'
    paymentMethods: ['Transferência bancária', 'Vinti4', 'Numerário no levantamento'],
    delivery: [
      { id: 'pickup', label: 'Levantamento num ponto na Praia', price: 0 },
      { id: 'delivery', label: 'Entrega na Praia', price: 0 }      // placeholder: definir preço
    ],
    // Site público: endereço da Google Apps Script web app (ver preorder/README.md).
    // Vazio: no link de pré-visualização do Claude os pedidos vão para a base de dados do artifact.
    endpoint: ''
  },

  // Next limited drop (used by any product with limited: true and the KRTP countdown)
  nextDropDate: '2027-02-14T19:00:00Z',

  // Featured YouTube video. Leave empty to show the placeholder.
  // Example: 'dQw4w9WgXcQ' (the part after watch?v=)
  youtubeId: '',

  socials: {
    instagram: 'https://www.instagram.com/kurent.238/',
    tiktok: '',                 // falta o link: enquanto estiver vazio, o TikTok não aparece no site
    youtube: 'https://www.youtube.com/@kurent238-1',
    strava: 'https://www.strava.com/clubs/1913632'
  },

  // Optional: POST waitlist submissions to a real endpoint (Formspree, Zapier,
  // Google Apps Script, Shopify customer form, your own API...).
  // When empty, submissions are kept in this browser's localStorage only.
  waitlistEndpoint: ''
};

/*
  PRODUCT FIELDS
  id, pillar ('movement' | 'team' | 'krtp'), category ('apparel' | 'art')
  name, price (CVE, placeholder até definirem os preços reais), description, details[]
  preorder: true  -> pode ser pré-encomendado; false -> só em exposição ("Em breve")
  colors: [{ name, swatch, art }]  -> 'art' drives the placeholder illustration
  sizes: [] (empty for art)
  shape / art: no longer used for images (kept for reference)
  images: { [colorName]: ['front.jpg', 'back.jpg'] } -> product images; the first is shown on the card,
    the second appears on hover and both are shown in the product view (imageLabels names them)
  splitColors: true -> one card per colour in the grid
  brand: 'sport-life' (three ovals KRT logo) | 'krt-team' -> shows that mark on the card and in the product view
  pillar: 'movement' = Streetlifting section, 'sportlife' = Sport Life section
  videos: { [colorName]: { src, poster } } -> muted looping product video (takes priority over images)
  limited: true  -> shows the "Limited" badge and edition info
  edition: number of pieces (for limited items)
  meaning: text for art pieces
*/
window.KURENT_PRODUCTS = [
  {
    id: 'sl-sport-life-tee',
    pillar: 'sportlife',
    category: 'apparel',
    brand: 'sport-life',
    name: 'T-shirt Kurent Sport Life',
    price: 2500,
    preorder: true,
    images: { Preto: ['assets/mockup-sport-life-tee-back.jpg'] },
    description: 'A primeira peça da Sport Life. T-shirt de algodão pesado com o print Kurent Sport Life nas costas: estrelas, logótipo KRT, monograma e EST. 2026.',
    details: ['Malha de algodão pesado', 'Corte largo, ligeiramente quadrado', 'Print nas costas: Kurent Sport Life', 'Drop 01: sem limite de peças'],
    colors: [{ name: 'Preto', swatch: '#0D0D0D' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
  },
  {
    id: 'mv-dirty-hands-tee',
    pillar: 'movement',
    category: 'apparel',
    brand: 'krt-team',
    name: 'T-shirt Dirty Hands Clean Form',
    price: 2500,
    preorder: true,
    images: { Preto: ['assets/mockup-dirty-hands-tee.jpg'] },
    description: 'T-shirt preta com "Dirty Hands Clean Form" no peito e o monograma KRT por baixo. A peça do desafio.',
    details: ['Malha de algodão', 'Corte largo', 'Print no peito com monograma KRT', 'Etiqueta KRT team na gola'],
    colors: [{ name: 'Preto', swatch: '#0D0D0D' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
  },
  {
    id: 'mv-monogram-shorts',
    pillar: 'movement',
    category: 'apparel',
    brand: 'krt-team',
    name: 'Calção Monograma',
    price: 1800,
    preorder: true,
    images: { Preto: ['assets/mockup-shorts.jpg'] },
    description: 'Calção preto de treino, comprido até à praia, com o monograma KRT na perna esquerda. Vai da barra para o mar.',
    details: ['Tecido leve de treino', 'Entreperna de 7"', 'Elástico com cordão interior', 'Monograma KRT, perna esquerda'],
    tech: ['fecho', 'cordao', 'mar', 'leve'],
    techNote: 'Especificação enviada ao fornecedor (em produção)',
    colors: [{ name: 'Preto', swatch: '#0D0D0D' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL']
  },
  {
    id: 'mv-mon-sujo-jacket',
    pillar: 'movement',
    category: 'apparel',
    brand: 'krt-team',
    name: 'Casaco Mon Sujo Dinhero Limpo',
    price: null,                // sem preço: pré-encomenda em breve
    preorder: false,
    images: { Grafite: ['assets/mockup-jacket-front.jpg', 'assets/mockup-jacket-back.jpg'] },
    imageLabels: ['Frente', 'Costas'],
    description: 'Casaco com capuz em dois tons. Logótipo KRT e monograma à frente; "Mon Sujo Dinhero Limpo" com a letra Sportlife nas costas.',
    details: ['Fecho inteiro com capuz', 'Dois tons: cinza e grafite', 'Frente: logótipo KRT e monograma', 'Costas: Mon Sujo Dinhero Limpo, letra Sportlife'],
    colors: [{ name: 'Grafite', swatch: 'linear-gradient(180deg,#9aa0a4 50%,#3a3e43 50%)' }],
    sizes: ['S', 'M', 'L', 'XL']
  }
];

/* Athletes — placeholders until real names/photos are ready.
   photo: 'assets/athlete-1.jpg' replaces the monogram card. */
window.KURENT_ATHLETES = [
  { name: 'Nome do atleta', discipline: 'Streetlifting', photo: '' },
  { name: 'Nome do atleta', discipline: 'Calistenia', photo: '' },
  { name: 'Nome do atleta', discipline: 'Streetlifting', photo: '' },
  { name: 'Nome do atleta', discipline: 'Calistenia', photo: '' }
];

/* Kurent Media feed (media.html) — vertical, one item per screen.
   type: 'video' | 'image'. ratio = width / height of the file (used on desktop
   so each item keeps its real proportions). focus = object-position on phones,
   where items fill the screen. id is used in links: media.html#training
   brand: 'sport-life' | 'krt-team' shows that wordmark instead of the tag text */
window.KURENT_MEDIA = [
  { id: 'training', brand: 'krt-team', type: 'video', src: 'assets/training-weighted-pullup.mp4', poster: 'assets/training-weighted-pullup-poster.jpg', ratio: 9 / 16, focus: '50% 45%',
    tag: 'Treino', title: 'Elevações com carga', caption: 'Discos no cinto, queixo acima da barra. Dirty hands, clean form.' },
  { id: 'squat', brand: 'krt-team', type: 'video', src: 'assets/training-squat.mp4', poster: 'assets/training-squat-poster.jpg', ratio: 16 / 9, focus: '50% 50%',
    tag: 'Treino', title: 'Agachamento com barra', caption: '' },
  { id: 'chalk', type: 'image', src: 'assets/training-chalk-hands.jpg', ratio: 787 / 1400, focus: '50% 60%',
    tag: 'Treino', title: 'Magnésio antes do trabalho', caption: 'Mãos prontas, disco à espera.' },
  { id: 'press', brand: 'krt-team', type: 'video', src: 'assets/training-press.mp4', poster: 'assets/training-press-poster.jpg', ratio: 16 / 9, focus: '50% 50%',
    tag: 'Treino', title: 'Press acima da cabeça', caption: '' },
  { id: 'forest', type: 'image', src: 'assets/lifestyle-sport-life-back.jpg', ratio: 1200 / 1477, focus: '50% 60%',
    tag: 'Estilo de vida', title: 'Spritu forti na floresta', caption: 'A t-shirt Kurent Sport Life, entre as rochas.' },
  { id: 'sl-hike', brand: 'sport-life', type: 'image', src: 'assets/sportlife-hike.jpg', ratio: 1600 / 900, focus: '35% 50%',
    tag: 'Sport Life', title: 'Caminhada na serra', caption: '' },
  { id: 'sl-park-back', brand: 'sport-life', type: 'image', src: 'assets/sportlife-park-back.jpg', ratio: 1600 / 1200, focus: '55% 45%',
    tag: 'Sport Life', title: 'Entre séries', caption: '' },
  { id: 'tee-concept', brand: 'sport-life', type: 'video', src: 'assets/sport-life-tee-concept.mp4', poster: 'assets/sport-life-tee-concept-poster.jpg', ratio: 9 / 16, focus: '50% 50%',
    tag: 'Produto', title: 'Conceito: a t-shirt Sport Life', caption: 'Frente e costas da primeira t-shirt Kurent.', link: { href: 'index.html#sportlife', label: 'Ver a t-shirt' } },
  { id: 'sl-field', brand: 'sport-life', type: 'image', src: 'assets/sportlife-field.jpg', ratio: 1600 / 902, focus: '50% 40%',
    tag: 'Sport Life', title: 'Céu aberto', caption: '' },
  { id: 'sl-park', brand: 'sport-life', type: 'image', src: 'assets/sportlife-park-calisthenics.jpg', ratio: 1200 / 1600, focus: '45% 60%',
    tag: 'Sport Life', title: 'Parque ao sol', caption: '' },
  { id: 'plate', brand: 'krt-team', type: 'image', src: 'assets/training-plate-monogram.jpg', ratio: 787 / 1400, focus: '55% 45%',
    tag: 'Treino', title: 'Com carga', caption: '15 kg no cinto, KRT no peito.' },
  { id: 'pullups', brand: 'krt-team', type: 'video', src: 'assets/training-pullups-wide.mp4', poster: 'assets/training-pullups-wide-poster.jpg', ratio: 16 / 9, focus: '50% 40%',
    tag: 'Treino', title: 'Elevações', caption: '' },
  { id: 'dirty-hands', type: 'image', src: 'assets/gym-plates-chain.jpg', ratio: 900 / 1200, focus: '50% 40%',
    tag: 'Treino', title: 'Dirty hands, clean form', caption: 'Discos, corrente e cinto. As ferramentas do trabalho.' },
  { id: 'dip-belt', brand: 'krt-team', type: 'image', src: 'assets/training-dip-belt.jpg', ratio: 787 / 1400, focus: '50% 45%',
    tag: 'Treino', title: 'Corrente posta, cabeça baixa', caption: 'A preparar o cinto de lastro entre séries.' },
  { id: 'rising', type: 'image', src: 'assets/lifestyle-boulders-full.jpg', ratio: 777 / 1307, focus: '50% 55%',
    tag: 'Mentalidade', title: 'Keep rising through pain', caption: 'Fica de pé diante do que é maior do que tu, e continua.' },
  { id: 'portrait', brand: 'sport-life', type: 'image', src: 'assets/lifestyle-portrait-color.jpg', ratio: 1200 / 1600, focus: '50% 35%',
    tag: 'Comunidade', title: 'O movimento é para todos', caption: 'Começa aqui.' }
];

/* Brand marks (files in assets/, black for light backgrounds, white for dark) */
window.KURENT_BRANDS = {
  'sport-life': { name: 'Sport Life', black: 'assets/krt-logo-black.png', white: 'assets/krt-logo-white.png', ratio: 471 / 95 },
  'krt-team': { name: 'KRT team', black: 'assets/krt-team-wordmark-black.png', white: 'assets/krt-team-wordmark-white.png', ratio: 1086 / 145 }
};

/* Legenda técnica (sistema gráfico): um ícone por promessa real da peça,
   desenhado dentro de um elo vertical. Usa-se em p.tech: ['fecho', ...] */
window.KURENT_TECH = {
  fecho:  { name: 'Fecho termocolado', text: 'Bolsos fechados, sem costura exposta.', icon: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="10" y="3" width="36" height="50" rx="18"/><path d="M28 14v28M22 18h12M22 24h12M22 30h12M22 36h12"/></svg>' },
  cordao: { name: 'Cordão interior', text: 'Ajusta por dentro, não salta no treino.', icon: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="10" y="3" width="36" height="50" rx="18"/><path d="M18 20h20"/><path d="M24 20c0 8-4 12-4 20M32 20c0 8 4 12 4 20"/></svg>' },
  mar:    { name: 'Secagem rápida', text: 'Seca rápido, da barra para a água.', icon: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="10" y="3" width="36" height="50" rx="18"/><path d="M17 24c4-4 7 4 11 0s7 4 11 0M17 32c4-4 7 4 11 0s7 4 11 0"/></svg>' },
  leve:   { name: 'Tecido leve', text: 'Respira e seca rápido, para treinar ao calor.', icon: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="10" y="3" width="36" height="50" rx="18"/><path d="M20 30l8-12 8 12M23 26h10"/><path d="M19 38h18"/></svg>' },
  carga:  { name: 'Feito para carga', text: 'Costuras reforçadas para o cinto de lastro.', icon: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="10" y="3" width="36" height="50" rx="18"/><circle cx="28" cy="22" r="5"/><path d="M28 27v12M22 33h12"/></svg>' },
  sempvc: { name: 'Estampa sem PVC', text: 'Tinta a água, sem plastisol.', icon: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="10" y="3" width="36" height="50" rx="18"/><path d="M28 16c-5 7-7 10-7 14a7 7 0 0 0 14 0c0-4-2-7-7-14z"/><path d="M18 42L38 14"/></svg>' }
};
