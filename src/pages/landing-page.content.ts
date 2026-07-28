import {
  Brain, Camera, Fingerprint, Globe, History, Instagram, LifeBuoy, Link2,
  MessageCircle, Package, Repeat, Share2, ShieldCheck, Store, Target,
  TrendingUp, Upload, Palette, ShoppingBag, MessageCircleMore,
} from 'lucide-react';

export type Lang = 'es' | 'en';

export type ChatStep = { from: 'customer' | 'agent' | 'system' | 'divider'; text: string };

export type Skill = { id: string; label: string; title: string; blurb: string; points: string[]; chat: ChatStep[] };

export type Feat = { icon: typeof ShieldCheck; title: string; body: string; span?: string; big?: boolean };

export type PlanRow = {
  id: string; name: string; who: string; monthly: number; annual: number;
  conv: string; seats: string; products: string; overage: string;
  popular: boolean; cta: string; features: string[];
};

export type ChannelItem = { icon: typeof Store; iconColor: string; label: string; badge: string };

export type Faq = { q: string; a: string };

export type ControlCard = { alt: string; title: string; body: string };

export type ImpactCard = { title: string; body: string };

export type FeatCategory = { id: string; label: string; features: Feat[] };

export type StoreTile = { name: string; price: string; from: string; to: string };

export interface LandingCopy {
  documentTitle: string;
  nav: { store: string; sells: string; ai: string; pricing: string; login: string; cta: string };
  hero: {
    prefix: string;
    verbs: string[];
    paragraph: string;
    ctaPrimary: string;
    ctaSecondary: string;
    traits: string[];
  };
  bioLink: { url: string; ariaLabel: string; copiedLabel: string; defaultLabel: string };
  phone: {
    tabStore: string; tabChat: string;
    storeBrand: string; storeCategory: string; storeUrl: string; storeCta: string;
    tiles: StoreTile[];
    chatOnline: string;
    heroScript: ChatStep[];
    closedTitle: string; closedSubtitle: string;
  };
  marquee: string[];
  impact: { eyebrow: string; title: string; cards: ImpactCard[] };
  miniStore: { eyebrow: string; title: string; lead: string; features: { icon: typeof Link2; title: string; body: string }[] };
  igBio: {
    statLabels: [string, string, string];
    name: string; handle: string; bioLine: string; linkHint: string;
  };
  sells: { eyebrow: string; title: string; lead: string; replay: string; skills: Skill[] };
  voice: {
    eyebrow: string; titleA: string; titleB: string; lead: string; disclaimer: string;
    toggleRobot: string; toggleBrand: string;
    robotChat: ChatStep[]; brandChat: ChatStep[]; chips: string[];
  };
  ai: { eyebrow: string; title: string; lead: string; bigCardChat: ChatStep[]; categories: FeatCategory[] };
  howItWorks: { eyebrow: string; title: string; steps: { icon: typeof Upload; title: string; body: string }[] };
  pricing: {
    eyebrow: string; title: string; lead: string;
    cycleMonthly: string; cycleAnnual: string; pricesNote: string;
    perMonth: string; perYear: string; copSuffix: string; annualSavings: (perMonth: string) => string;
    ctaButton: string; trialNote: string; popularBadge: string;
    metricLabels: [string, string, string, string];
    convSuffix: string; overageSuffix: string;
    overageTitle: string; overageBody: string;
    plans: PlanRow[];
  };
  faq: { eyebrow: string; title: string; items: Faq[] };
  control: {
    eyebrow: string; title: string; cards: ControlCard[];
    calloutBadge: string; ownerCalmAlt: string;
  };
  meanwhile: { eyebrow: string; title: string; lead: string; channels: ChannelItem[] };
  closing: {
    title: string; body: string; emailPlaceholder: string; emailAriaLabel: string;
    cta: string; note: string; ownerWinAlt: string;
  };
  footer: {
    tagline: string; productHeading: string; productLinks: [string, string, string, string, string];
    accountHeading: string; login: string; signup: string;
    copyright: string; location: string;
  };
  langToggleAriaLabel: string;
}

const STORE_COLORS: [string, string][] = [['#7c3aed', '#4f2aa8'], ['#ec4899', '#a21caf'], ['#6d28d9', '#9333ea'], ['#c026d3', '#7c3aed']];
const STORE_PRICES = ['$149.900', '$79.900', '$189.900', '$69.900'];

const es: LandingCopy = {
  documentTitle: 'Zelora — Tu tienda con vendedor de IA incluido',
  nav: { store: 'Tu tienda', sells: 'Cómo vende', ai: 'Su IA', pricing: 'Precios', login: 'Iniciar sesión', cta: 'Crear mi tienda' },
  hero: {
    prefix: 'Tu tienda que',
    verbs: ['vende sola.', 'cierra ventas.', 'habla como tú.', 'nunca cierra.'],
    paragraph: 'Zelora te arma una mini-tienda para tu bio: tus clientes ven tus productos y un vendedor con IA que habla como tu marca los asesora, responde el «está caro» y arma el pedido en pesos. Sin apps, sin código.',
    ctaPrimary: 'Crear mi tienda',
    ctaSecondary: 'Míralo vender',
    traits: ['7 días gratis, sin tarjeta', 'En COP', 'Sin código'],
  },
  bioLink: { url: 'zelora.shop/tu-marca', ariaLabel: 'Copiar el link de tu tienda', copiedLabel: '¡copiado!', defaultLabel: 'el link de tu bio' },
  phone: {
    tabStore: 'Tienda', tabChat: 'Chat',
    storeBrand: 'Luna Fit', storeCategory: 'Ropa deportiva · Bogotá', storeUrl: 'zelora.shop/luna-fit', storeCta: 'Hablar con la tienda',
    tiles: [
      { name: 'Legging Pulse', price: STORE_PRICES[0], from: STORE_COLORS[0][0], to: STORE_COLORS[0][1] },
      { name: 'Top Pulse', price: STORE_PRICES[1], from: STORE_COLORS[1][0], to: STORE_COLORS[1][1] },
      { name: 'Conjunto Flow', price: STORE_PRICES[2], from: STORE_COLORS[2][0], to: STORE_COLORS[2][1] },
      { name: 'Short Move', price: STORE_PRICES[3], from: STORE_COLORS[3][0], to: STORE_COLORS[3][1] },
    ],
    chatOnline: 'en línea · 2:13 a. m.',
    heroScript: [
      { from: 'customer', text: 'Hola, ¿tienen leggings de talle alto?' },
      { from: 'agent', text: 'Sí. El **Legging Pulse** de alta compresión: talle alto y no se transparenta. Está en **$149.900**. ¿Qué talla usas?' },
      { from: 'customer', text: 'M, pero me parece caro.' },
      { from: 'agent', text: 'Hoy tiene envío gratis. Con el **Top Pulse** el conjunto queda en **$189.900** — ahorras $32.000. ¿Te lo reservo en talla M?' },
      { from: 'customer', text: 'Listo, de una.' },
      { from: 'system', text: 'Pedido #1042 creado · $189.900 COP' },
    ],
    closedTitle: 'Venta cerrada sola',
    closedSubtitle: 'Pedido #1042 · $189.900 COP · 2:15 a. m.',
  },
  marquee: [
    'Habla como tu marca', 'Nunca inventa', 'Cierra la venta', 'Sube el ticket',
    'Hace seguimiento', 'Sabe tu stock', 'Recuerda al cliente', 'Lee fotos de producto',
    'Aprende con cada venta', 'Sabe cuándo llamarte', 'Atiende a toda hora', 'Todo en COP',
  ],
  impact: {
    eyebrow: 'El impacto', title: 'Lo que cambia desde el primer día',
    cards: [
      { title: 'Vende mientras no estás', body: 'Tu vendedor responde, asesora y cierra el pedido a cualquier hora — vos seguís con lo tuyo.' },
      { title: 'Habla como tu marca', body: 'Aprende tu tono real: tus saludos, tus precios, tus emojis. Nunca suena a bot.' },
      { title: 'Nunca inventa', body: 'Solo ofrece lo que está en tu catálogo real. Si no lo vendes, no lo promete.' },
    ],
  },
  miniStore: {
    eyebrow: 'Tu mini-tienda', title: 'El link de tu bio, ahora vende',
    lead: 'Tus clientes tocan un link, ven tus productos con precio en COP y el vendedor con IA los atiende ahí mismo. Sin página web, sin apps, sin código.',
    features: [
      { icon: Link2, title: 'Un link para tu bio', body: 'Compártelo en Instagram, TikTok o WhatsApp. Tu tienda, sin apps ni página web.' },
      { icon: Palette, title: 'Con tu marca', body: 'Colores, logo y estilo. Se ve tuya, no un formulario genérico.' },
      { icon: ShoppingBag, title: 'Productos y carrito', body: 'Fotos, precio en COP, ficha y carrito — todo dentro del link.' },
      { icon: MessageCircleMore, title: 'El vendedor adentro', body: 'El chat con IA vive en la misma tienda: asesora, arma el carrito y cierra.' },
    ],
  },
  igBio: { statLabels: ['posts', 'seguidores', 'seguidos'], name: 'Luna Fit', handle: '@luna.fit', bioLine: 'Ropa deportiva 🏃‍♀️ Envíos a todo el país 📦', linkHint: 'Toca el link y se abre tu tienda con el vendedor listo' },
  sells: {
    eyebrow: 'Cómo vende', title: 'Un vendedor, no un bot de respuestas',
    lead: 'Su trabajo no es contestar rápido: es avanzar cada conversación hacia una venta. Elige una jugada y mírala en un chat real.',
    replay: 'Repetir jugada',
    skills: [
      {
        id: 'asesora', label: 'Asesora',
        title: 'Recomienda como quien se sabe el catálogo de memoria',
        blurb: 'Entiende qué busca el cliente y ofrece el producto correcto — solo de tu catálogo real, nunca inventado.',
        points: ['Busca por talla, color, uso y disponibilidad real', 'Si algo está agotado, ofrece la alternativa más cercana'],
        chat: [
          { from: 'customer', text: 'Busco algo para entrenar que no se transparente' },
          { from: 'agent', text: 'El **Legging Pulse** de alta compresión es ideal: squat-proof y talle alto. ¿Lo quieres en negro o en vino?' },
          { from: 'customer', text: 'En vino' },
        ],
      },
      {
        id: 'cierra', label: 'Cierra',
        title: 'Maneja el «está caro» y termina en pedido',
        blurb: 'No se rinde en la primera objeción: usa tus promociones y arma el pedido sin sacar al cliente del chat.',
        points: ['Responde objeciones con tus promociones vigentes', 'Crea el pedido en COP dentro de la misma conversación'],
        chat: [
          { from: 'customer', text: 'Uy no, muy caro' },
          { from: 'agent', text: 'Hoy tiene envío gratis, y con el **Top Pulse** el conjunto queda en **$189.900** — ahorras $32.000. ¿Te lo reservo?' },
          { from: 'customer', text: 'Bueno ya, convénceme jaja' },
          { from: 'system', text: 'Pedido #1043 creado · $189.900 COP' },
        ],
      },
      {
        id: 'seguimiento', label: 'Hace seguimiento',
        title: 'Vuelve por la venta que quedó pensándose',
        blurb: 'Si alguien dijo «déjame pensarlo», regresa con un mensaje oportuno antes de que la venta se enfríe.',
        points: ['Recuerda qué producto y talla quedaron en pausa', 'Tú defines cuándo y cuántas veces insiste'],
        chat: [
          { from: 'customer', text: 'Déjame pensarlo y te aviso' },
          { from: 'divider', text: '18 horas después' },
          { from: 'agent', text: 'Te guardé el conjunto Pulse en talla M. Hoy sigue con envío gratis, ¿te lo mando?' },
          { from: 'customer', text: 'Bueno sí, de una' },
        ],
      },
      {
        id: 'ayuda', label: 'Pide ayuda',
        title: 'Detecta cuándo hace falta una persona',
        blurb: 'Cuando el caso lo amerita, te pasa la conversación con todo el contexto. Tú siempre tienes el control.',
        points: ['Escala facturación, garantías y casos sensibles', 'Te avisa con un resumen para que sigas sin releer todo'],
        chat: [
          { from: 'customer', text: '¿Me pueden facturar a nombre de mi empresa?' },
          { from: 'agent', text: 'Claro. Eso lo coordina mejor alguien del equipo: le paso tu chat a Andrés con todo el contexto.' },
          { from: 'system', text: 'Conversación asignada a Andrés' },
        ],
      },
    ],
  },
  voice: {
    eyebrow: 'Suena a ti', titleA: 'No suena a bot.', titleB: 'Suena a ti.',
    lead: 'Sube tus chats de WhatsApp o Instagram — o contesta una mini-entrevista de 2 minutos — y tu vendedor aprende tu estilo. Cambia el interruptor y escucha la diferencia.',
    disclaimer: 'Tus chats se analizan para aprender tu estilo y se descartan. Nunca guardamos las conversaciones de tus clientes.',
    toggleRobot: 'Un bot cualquiera', toggleBrand: 'Tu voz',
    robotChat: [
      { from: 'customer', text: 'Holaa tienen las pulseras de perlas?' },
      { from: 'agent', text: 'Hola. Gracias por contactarnos. ¿En qué puedo ayudarle el día de hoy?' },
    ],
    brandChat: [
      { from: 'customer', text: 'Holaa tienen las pulseras de perlas?' },
      { from: 'agent', text: 'Holaa cómo vas 🫶🏻' },
      { from: 'agent', text: 'Claro! Esas te las hago personalizadas' },
      { from: 'agent', text: 'Están en 35mil ✨ De qué color las quieres ?' },
    ],
    chips: ['«35mil», no «$35.000»', 'ráfagas de mensajes cortos', 'tus emojis 🫶🏻✨', 'cero «estimado cliente»'],
  },
  ai: {
    eyebrow: 'No es un bot de respuestas', title: 'Los superpoderes de tu vendedor',
    lead: 'Cada uno responde un miedo o desbloquea una venta. Todo esto ya viene incluido.',
    bigCardChat: [
      { from: 'agent', text: 'Holaa cómo vas 🫶🏻' },
      { from: 'agent', text: 'Están en **35mil** ✨ De qué color las quieres ?' },
    ],
    categories: [
      {
        id: 'voz', label: 'Suena a vos',
        features: [
          { icon: Fingerprint, title: 'Habla con tu voz', body: 'Aprende tu estilo de tus chats reales: saludo, «35mil», muletillas, emojis y hasta tu ritmo de mensajes.', big: true },
          { icon: ShieldCheck, title: 'Nunca inventa', body: 'Solo tu catálogo, tus precios y tus promos reales. No promete lo que no vendes.' },
          { icon: History, title: 'Recuerda al cliente', body: 'Reconoce a quien ya compró y su historial entre conversaciones.' },
        ],
      },
      {
        id: 'vende', label: 'Vende más',
        features: [
          { icon: Target, title: 'Cierra la venta', body: 'Responde el «está caro» y arma el pedido en COP sin sacar al cliente del chat.' },
          { icon: TrendingUp, title: 'Sube el ticket', body: 'Sabe qué combina con qué: ofrece el combo o la alternativa premium.' },
          { icon: Repeat, title: 'Hace seguimiento', body: 'Vuelve por el «déjame pensarlo» en tu voz, cuando tú decidas.' },
          { icon: Package, title: 'Sabe tu stock', body: 'No vende lo agotado; descuenta al confirmar el pedido.' },
        ],
      },
      {
        id: 'soporte', label: 'Nunca te deja solo',
        features: [
          { icon: Brain, title: 'Aprende sola', body: 'Con cada pedido cerrado y cada corrección humana, vende un poco mejor.' },
          { icon: Camera, title: 'Lee fotos de producto', body: 'Subes una foto y arma la ficha: nombre, categoría y detalles. Cargar tu catálogo en segundos.' },
          { icon: LifeBuoy, title: 'Sabe cuándo pedir ayuda', body: 'Detecta casos sensibles y te pasa el chat con todo el contexto.' },
        ],
      },
    ],
  },
  howItWorks: {
    eyebrow: 'Cómo empiezas', title: 'Listo para vender en 3 pasos',
    steps: [
      { icon: Upload, title: 'Sube tus productos', body: 'A mano o con una foto — la IA arma la ficha por ti. Precios en COP.' },
      { icon: Fingerprint, title: 'Enséñale tu voz', body: 'Sube tus chats o contesta la mini-entrevista. Aprende a hablar como tú.' },
      { icon: Share2, title: 'Comparte tu link', body: 'Pon tu tienda en la bio y empieza a recibir pedidos. Tú revisas todo desde tu inbox.' },
    ],
  },
  pricing: {
    eyebrow: 'Precios', title: 'Un plan para cada momento de tu tienda',
    lead: 'Todos incluyen tu vendedor con IA completo: voz de tu marca, cierre y carrito en COP. Empieza con 7 días gratis, sin tarjeta.',
    cycleMonthly: 'Mensual', cycleAnnual: 'Anual', pricesNote: 'Precios en COP · IVA incluido',
    perMonth: '/mes', perYear: '/año', copSuffix: 'en pesos colombianos',
    annualSavings: (perMonth: string) => `≈ ${perMonth}/mes · 2 meses gratis`,
    ctaButton: 'Empezar gratis', trialNote: '7 días gratis · sin tarjeta', popularBadge: '★ Más popular',
    metricLabels: ['Conversaciones', 'Asientos', 'Productos', 'Pasado el cupo'],
    convSuffix: '/mes', overageSuffix: '/conv',
    overageTitle: '¿Vendes más de lo que incluye tu plan?',
    overageBody: 'No te cortamos. Sigues vendiendo y solo pagas las conversaciones extra — el pay as you go se cobra al final del mes.',
    plans: [
      {
        id: 'emprende', name: 'Emprende', who: 'Para empezar a vender por chat, tú solo.',
        monthly: 69900, annual: 699000, conv: '200', seats: '1', products: '50', overage: '$200',
        popular: false, cta: 'Todo lo esencial para vender',
        features: ['Mini-tienda + link para bio', 'Widget para tu web', 'Voz de tu marca', 'Nunca inventa · cierra en COP', 'Foto-IA de producto', 'Un inbox + handoff a humano', 'Soporte por correo'],
      },
      {
        id: 'crece', name: 'Crece', who: 'Para vender más y en piloto automático.',
        monthly: 169900, annual: 1699000, conv: '1.000', seats: '3', products: '500', overage: '$150',
        popular: true, cta: 'Todo lo de Emprende, y además',
        features: ['Seguimiento proactivo', 'Aprende sola con cada venta', 'Recomienda y sube el ticket', 'Analítica completa', 'Promociones', 'Soporte prioritario', 'WhatsApp e Instagram: acceso temprano'],
      },
      {
        id: 'negocio', name: 'Negocio', who: 'Para escalar con equipo y todos los canales.',
        monthly: 399900, annual: 3999000, conv: '3.000', seats: '10', products: 'Ilimitados', overage: '$120',
        popular: false, cta: 'Todo lo de Crece, y además',
        features: ['WhatsApp + Instagram prioritarios', 'API y webhooks', 'Onboarding dedicado', 'Base de conocimiento a medida', 'SLA y soporte prioritario'],
      },
    ],
  },
  faq: {
    eyebrow: 'Preguntas frecuentes', title: 'Lo que todo el mundo pregunta',
    items: [
      { q: '¿Cómo venden mis clientes si no tengo página web?', a: 'Con tu mini-tienda: un link que pones en tu bio de Instagram, TikTok o en tu WhatsApp. Tus clientes entran, ven tus productos y el vendedor con IA los atiende y cierra el pedido. Sin apps, sin código.' },
      { q: '¿Se conecta directo con mi Instagram y mi WhatsApp?', a: 'La conexión directa con Instagram y WhatsApp llega muy pronto. Hoy vendes compartiendo el link de tu tienda en tu bio y tus chats — que es justo como ya mueves clientes desde esas redes.' },
      { q: '¿Va a inventar productos o precios?', a: 'No. Solo habla de lo que está en tu catálogo real: tus productos, tus precios, tus promociones. Si no lo vendes, no lo promete. Y nunca inventa un descuento que no autorizaste.' },
      { q: '¿Va a sonar como robot?', a: 'No, y eso nos diferencia. Aprende a escribir de tus propios chats — tu saludo, tu forma de dar precios, tus emojis. Tus clientes sienten que les escribes tú.' },
      { q: '¿Necesito saber de tecnología?', a: 'Para nada. Lo armas chateando con él, como si entrenaras a un empleado nuevo. En minutos lo tienes vendiendo en tu link.' },
    ],
  },
  control: {
    eyebrow: 'Tu marca al mando', title: 'Tú tienes el control',
    calloutBadge: 'Zelora atendiendo · 3 chats activos',
    ownerCalmAlt: 'Dueña de tienda trabajando tranquila en su laptop',
    cards: [
      { alt: 'Catálogo real de Zelora con productos, stock y precios', title: 'Nunca inventa', body: 'Solo ofrece productos, precios y promociones de tu catálogo real. Si no lo vendes, no lo promete.' },
      { alt: 'Inbox real de Zelora con los botones para tomar la conversación', title: 'Un solo inbox', body: 'Todas las conversaciones en un lugar: entras a cualquier chat y tomas el mando cuando quieras.' },
      { alt: 'Panel de analytics de Zelora con conversaciones, CVR y automatización', title: 'Todo queda medido', body: 'Conversaciones, pedidos creados desde el chat y costos de IA. Sabes qué vendió mientras no estabas.' },
    ],
  },
  meanwhile: {
    eyebrow: 'Mientras tanto, tú', title: 'A lo tuyo, sin el celular en la mano',
    lead: 'Tu tienda vende y tú a lo tuyo. Compártela donde ya tienes a tus clientes — y muy pronto, también por Instagram y WhatsApp directo:',
    channels: [
      { icon: Store, iconColor: '#c4b5fd', label: 'Mini-tienda con link para tu bio', badge: 'Disponible' },
      { icon: Globe, iconColor: '#c4b5fd', label: 'Widget para tu página web', badge: 'Disponible' },
      { icon: Instagram, iconColor: '#e1306c', label: 'Instagram', badge: 'Muy pronto' },
      { icon: MessageCircle, iconColor: '#25d366', label: 'WhatsApp', badge: 'Muy pronto' },
    ],
  },
  closing: {
    title: 'Arma tu tienda. Ponla a vender hoy.',
    body: 'Crea tu mini-tienda, enséñale tu voz al vendedor y comparte tu link. Lo pruebas chateando con él antes de mostrarlo a un solo cliente.',
    emailPlaceholder: 'tu@correo.com', emailAriaLabel: 'Correo electrónico',
    cta: 'Crear mi tienda', note: '7 días gratis · Sin tarjeta de crédito · Cancela cuando quieras',
    ownerWinAlt: 'Dueña de tienda celebrando una venta frente a su laptop',
  },
  footer: {
    tagline: 'Tu tienda con un vendedor de IA que cierra ventas por chat con la voz de tu marca, hecho para ecommerce en Colombia.',
    productHeading: 'Producto',
    productLinks: ['Tu tienda', 'Cómo vende', 'Su IA', 'Precios', 'Crear mi tienda'],
    accountHeading: 'Cuenta', login: 'Iniciar sesión', signup: 'Crear cuenta',
    copyright: '© 2026 Zelora · Hecho para vender en LatAm', location: 'Bogotá, Colombia',
  },
  langToggleAriaLabel: 'Cambiar idioma',
};

const en: LandingCopy = {
  documentTitle: 'Zelora — Your store with an AI seller included',
  nav: { store: 'Your store', sells: 'How it sells', ai: 'Its AI', pricing: 'Pricing', login: 'Log in', cta: 'Create my store' },
  hero: {
    prefix: 'Your store that',
    verbs: ['sells itself.', 'closes sales.', 'sounds like you.', 'never closes.'],
    paragraph: "Zelora builds a mini-store for your bio: your customers see your products, and an AI seller that sounds like your brand advises them, handles the “it's expensive” objection, and creates the order in pesos. No apps, no code.",
    ctaPrimary: 'Create my store',
    ctaSecondary: 'Watch it sell',
    traits: ['7 days free, no card', 'Priced in COP', 'No code'],
  },
  bioLink: { url: 'zelora.shop/your-brand', ariaLabel: 'Copy your store link', copiedLabel: 'copied!', defaultLabel: 'the link for your bio' },
  phone: {
    tabStore: 'Store', tabChat: 'Chat',
    storeBrand: 'Luna Fit', storeCategory: 'Activewear · Bogotá', storeUrl: 'zelora.shop/luna-fit', storeCta: 'Chat with the store',
    tiles: [
      { name: 'Legging Pulse', price: STORE_PRICES[0], from: STORE_COLORS[0][0], to: STORE_COLORS[0][1] },
      { name: 'Top Pulse', price: STORE_PRICES[1], from: STORE_COLORS[1][0], to: STORE_COLORS[1][1] },
      { name: 'Flow Set', price: STORE_PRICES[2], from: STORE_COLORS[2][0], to: STORE_COLORS[2][1] },
      { name: 'Move Shorts', price: STORE_PRICES[3], from: STORE_COLORS[3][0], to: STORE_COLORS[3][1] },
    ],
    chatOnline: 'online · 2:13 AM',
    heroScript: [
      { from: 'customer', text: 'Hi, do you have high-waisted leggings?' },
      { from: 'agent', text: "Yes. The **Legging Pulse**, high-compression: high-waisted and fully opaque. It's **$149,900 COP**. What size do you wear?" },
      { from: 'customer', text: "M, but that feels pricey." },
      { from: 'agent', text: 'Free shipping today. Add the **Top Pulse** and the set comes to **$189,900** — you save $32,000. Want me to hold it in size M?' },
      { from: 'customer', text: "Yes, let's do it." },
      { from: 'system', text: 'Order #1042 created · $189,900 COP' },
    ],
    closedTitle: 'Sale closed, on its own',
    closedSubtitle: 'Order #1042 · $189,900 COP · 2:15 AM',
  },
  marquee: [
    'Sounds like your brand', 'Never makes things up', 'Closes the sale', 'Boosts the ticket',
    'Follows up', 'Knows your stock', 'Remembers the customer', 'Reads product photos',
    'Learns from every sale', 'Knows when to call you', 'Available around the clock', 'Everything in COP',
  ],
  impact: {
    eyebrow: 'The impact', title: 'What changes from day one',
    cards: [
      { title: "Sells while you're away", body: 'Your seller answers, advises, and closes the order any time of day — you keep doing your thing.' },
      { title: 'Sounds like your brand', body: "Learns your real tone: your greetings, your prices, your emojis. Never sounds like a bot." },
      { title: 'Never makes things up', body: "Only offers what's in your real catalog. If you don't sell it, it won't promise it." },
    ],
  },
  miniStore: {
    eyebrow: 'Your mini-store', title: 'The link in your bio, now selling',
    lead: 'Your customers tap a link, see your products priced in COP, and the AI seller helps them right there. No website, no apps, no code.',
    features: [
      { icon: Link2, title: 'One link for your bio', body: 'Share it on Instagram, TikTok, or WhatsApp. Your store, no apps or website needed.' },
      { icon: Palette, title: 'Looks like your brand', body: 'Your colors, logo, and style. It feels like yours, not a generic form.' },
      { icon: ShoppingBag, title: 'Products and cart', body: 'Photos, COP pricing, product pages, and cart — all inside the link.' },
      { icon: MessageCircleMore, title: 'The seller lives inside', body: 'The AI chat lives in the same store: it advises, builds the cart, and closes.' },
    ],
  },
  igBio: { statLabels: ['posts', 'followers', 'following'], name: 'Luna Fit', handle: '@luna.fit', bioLine: 'Activewear 🏃‍♀️ Shipping nationwide 📦', linkHint: 'Tap the link and your store opens with the seller ready to go' },
  sells: {
    eyebrow: 'How it sells', title: 'A seller, not an FAQ bot',
    lead: "Its job isn't to reply fast — it's to move every conversation toward a sale. Pick a play and watch it in a real chat.",
    replay: 'Replay',
    skills: [
      {
        id: 'asesora', label: 'Advises',
        title: 'Recommends like someone who knows the catalog by heart',
        blurb: 'Understands what the customer wants and offers the right product — only from your real catalog, never invented.',
        points: ['Searches by size, color, use case, and real availability', "If something is sold out, it offers the closest alternative"],
        chat: [
          { from: 'customer', text: "Looking for something for training that isn't see-through" },
          { from: 'agent', text: 'The **Legging Pulse**, high-compression, is perfect: squat-proof and high-waisted. Black or wine red?' },
          { from: 'customer', text: 'Wine red' },
        ],
      },
      {
        id: 'cierra', label: 'Closes',
        title: 'Handles "it\'s expensive" and turns it into an order',
        blurb: "It doesn't give up on the first objection: it uses your promotions and builds the order without ever leaving the chat.",
        points: ['Handles objections using your active promotions', 'Creates the order in COP within the same conversation'],
        chat: [
          { from: 'customer', text: 'Ugh, too expensive' },
          { from: 'agent', text: 'Free shipping today, and with the **Top Pulse** the full set is **$189,900** — you save $32,000. Want me to hold it?' },
          { from: 'customer', text: "Fine, you've convinced me haha" },
          { from: 'system', text: 'Order #1043 created · $189,900 COP' },
        ],
      },
      {
        id: 'seguimiento', label: 'Follows up',
        title: 'Comes back for the sale left "thinking about it"',
        blurb: 'If someone said "let me think about it," it comes back with a well-timed message before the sale goes cold.',
        points: ['Remembers which product and size were left on hold', 'You decide when — and how many times — it follows up'],
        chat: [
          { from: 'customer', text: "Let me think about it, I'll let you know" },
          { from: 'divider', text: '18 hours later' },
          { from: 'agent', text: 'I saved the Pulse set for you in size M. Free shipping is still on today — should I send it?' },
          { from: 'customer', text: "Okay yes, let's do it" },
        ],
      },
      {
        id: 'ayuda', label: 'Asks for help',
        title: 'Knows when a human is needed',
        blurb: "When a case calls for it, it hands you the conversation with full context. You're always in control.",
        points: ['Escalates billing, warranty, and sensitive cases', 'Notifies you with a summary so you can pick up without rereading everything'],
        chat: [
          { from: 'customer', text: 'Can you invoice this under my company name?' },
          { from: 'agent', text: "Of course. Someone from the team can sort that out best — I'm handing your chat to Andrés with full context." },
          { from: 'system', text: 'Conversation assigned to Andrés' },
        ],
      },
    ],
  },
  voice: {
    eyebrow: 'Sounds like you', titleA: "It doesn't sound like a bot.", titleB: 'It sounds like you.',
    lead: 'Upload your WhatsApp or Instagram chats — or answer a 2-minute mini-interview — and your seller learns your style. Flip the switch and hear the difference.',
    disclaimer: "Your chats are analyzed to learn your style, then discarded. We never store your customers' conversations.",
    toggleRobot: 'Just any bot', toggleBrand: 'Your voice',
    robotChat: [
      { from: 'customer', text: 'Hiii do you have the pearl bracelets?' },
      { from: 'agent', text: 'Hello. Thank you for contacting us. How may I assist you today?' },
    ],
    brandChat: [
      { from: 'customer', text: 'Hiii do you have the pearl bracelets?' },
      { from: 'agent', text: "Heyyy how's it going 🫶🏻" },
      { from: 'agent', text: 'Yes! I can make those custom for you' },
      { from: 'agent', text: "They're 35k ✨ What color do you want?" },
    ],
    chips: ['"35k", not "$35,000.00"', 'short back-to-back messages', 'your emojis 🫶🏻✨', 'zero "dear valued customer"'],
  },
  ai: {
    eyebrow: "It's not an FAQ bot", title: "Your seller's superpowers",
    lead: 'Each one answers a fear or unlocks a sale. All of this comes included.',
    bigCardChat: [
      { from: 'agent', text: "Heyyy how's it going 🫶🏻" },
      { from: 'agent', text: "They're **35k** ✨ What color do you want?" },
    ],
    categories: [
      {
        id: 'voz', label: 'Sounds like you',
        features: [
          { icon: Fingerprint, title: 'Speaks in your voice', body: 'Learns your style from your real chats: your greeting, "35k", filler words, emojis, and even your messaging rhythm.', big: true },
          { icon: ShieldCheck, title: 'Never makes things up', body: "Only your real catalog, prices, and promos. It never promises what you don't sell." },
          { icon: History, title: 'Remembers the customer', body: 'Recognizes repeat buyers and their history across conversations.' },
        ],
      },
      {
        id: 'vende', label: 'Sells more',
        features: [
          { icon: Target, title: 'Closes the sale', body: 'Handles "it\'s expensive" and builds the order in COP without ever leaving the chat.' },
          { icon: TrendingUp, title: 'Increases order value', body: 'Knows what pairs with what: offers the combo or the premium alternative.' },
          { icon: Repeat, title: 'Follows up', body: 'Comes back for the "let me think about it" in your voice, whenever you decide.' },
          { icon: Package, title: 'Knows your stock', body: "Won't sell what's sold out; deducts stock when the order is confirmed." },
        ],
      },
      {
        id: 'soporte', label: 'Never leaves you alone',
        features: [
          { icon: Brain, title: 'Learns on its own', body: 'With every closed order and every human correction, it sells a little better.' },
          { icon: Camera, title: 'Reads product photos', body: 'Upload a photo and it builds the listing: name, category, and details. Load your catalog in seconds.' },
          { icon: LifeBuoy, title: 'Knows when to ask for help', body: 'Detects sensitive cases and hands you the chat with full context.' },
        ],
      },
    ],
  },
  howItWorks: {
    eyebrow: 'How you get started', title: 'Ready to sell in 3 steps',
    steps: [
      { icon: Upload, title: 'Upload your products', body: 'By hand or with a photo — the AI builds the listing for you. Priced in COP.' },
      { icon: Fingerprint, title: 'Teach it your voice', body: 'Upload your chats or answer the mini-interview. It learns to talk like you.' },
      { icon: Share2, title: 'Share your link', body: 'Put your store in your bio and start getting orders. You review everything from your inbox.' },
    ],
  },
  pricing: {
    eyebrow: 'Pricing', title: 'A plan for every stage of your store',
    lead: "Every plan includes your full AI seller: your brand's voice, closing, and cart in COP. Start with a 7-day free trial, no card required.",
    cycleMonthly: 'Monthly', cycleAnnual: 'Annual', pricesNote: 'Prices in COP · VAT included',
    perMonth: '/mo', perYear: '/yr', copSuffix: 'in Colombian pesos',
    annualSavings: (perMonth: string) => `≈ ${perMonth}/mo · 2 months free`,
    ctaButton: 'Start for free', trialNote: '7-day free trial · no card', popularBadge: '★ Most popular',
    metricLabels: ['Conversations', 'Seats', 'Products', 'After your cap'],
    convSuffix: '/mo', overageSuffix: '/conv',
    overageTitle: 'Selling more than your plan includes?',
    overageBody: "We won't cut you off. Keep selling and only pay for the extra conversations — pay as you go is billed at the end of the month.",
    plans: [
      {
        id: 'emprende', name: 'Start', who: 'To start selling by chat, on your own.',
        monthly: 69900, annual: 699000, conv: '200', seats: '1', products: '50', overage: '$200',
        popular: false, cta: 'Everything essential to sell',
        features: ['Mini-store + bio link', 'Widget for your website', "Your brand's voice", 'Never invents · closes in COP', 'AI product photos', 'One inbox + human handoff', 'Email support'],
      },
      {
        id: 'crece', name: 'Grow', who: 'To sell more, on autopilot.',
        monthly: 169900, annual: 1699000, conv: '1,000', seats: '3', products: '500', overage: '$150',
        popular: true, cta: 'Everything in Start, plus',
        features: ['Proactive follow-up', 'Learns on its own with every sale', 'Recommends and increases order value', 'Full analytics', 'Promotions', 'Priority support', 'WhatsApp & Instagram: early access'],
      },
      {
        id: 'negocio', name: 'Business', who: 'To scale with a team, across every channel.',
        monthly: 399900, annual: 3999000, conv: '3,000', seats: '10', products: 'Unlimited', overage: '$120',
        popular: false, cta: 'Everything in Grow, plus',
        features: ['Priority WhatsApp + Instagram', 'API and webhooks', 'Dedicated onboarding', 'Custom knowledge base', 'SLA and priority support'],
      },
    ],
  },
  faq: {
    eyebrow: 'Frequently asked questions', title: 'What everyone asks',
    items: [
      { q: "How do my customers buy if I don't have a website?", a: "With your mini-store: a link you put in your Instagram or TikTok bio, or in your WhatsApp. Your customers open it, see your products, and the AI seller helps them and closes the order. No apps, no code." },
      { q: 'Does it connect directly to my Instagram and WhatsApp?', a: "Direct Instagram and WhatsApp integration is coming very soon. Today you sell by sharing your store link in your bio and your chats — exactly how you already move customers from those channels." },
      { q: 'Will it make up products or prices?', a: "No. It only talks about what's in your real catalog: your products, your prices, your promotions. If you don't sell it, it won't promise it — and it never invents a discount you didn't authorize." },
      { q: 'Will it sound like a robot?', a: "No — and that's what sets us apart. It learns to write from your own chats: your greeting, how you quote prices, your emojis. Your customers feel like you're the one writing." },
      { q: 'Do I need to know anything about tech?', a: "Not at all. You set it up by chatting with it, like training a new employee. In minutes, it's selling on your link." },
    ],
  },
  control: {
    eyebrow: 'Your brand, in charge', title: "You're in control",
    calloutBadge: "Zelora is on it · 3 active chats",
    ownerCalmAlt: 'Store owner calmly working on her laptop',
    cards: [
      { alt: "Zelora's real catalog with products, stock, and prices", title: 'Never makes things up', body: "Only offers products, prices, and promotions from your real catalog. If you don't sell it, it won't promise it." },
      { alt: "Zelora's real inbox with the buttons to take over a conversation", title: 'One single inbox', body: 'Every conversation in one place: jump into any chat and take the wheel whenever you want.' },
      { alt: "Zelora's analytics panel with conversations, CVR, and automation", title: 'Everything gets measured', body: 'Conversations, orders created from chat, and AI costs. You know what sold while you were away.' },
    ],
  },
  meanwhile: {
    eyebrow: 'Meanwhile, you', title: 'Get on with your day, phone-free',
    lead: 'Your store sells while you get on with your day. Share it where your customers already are — and very soon, directly on Instagram and WhatsApp too:',
    channels: [
      { icon: Store, iconColor: '#c4b5fd', label: 'Mini-store with a link for your bio', badge: 'Available' },
      { icon: Globe, iconColor: '#c4b5fd', label: 'Widget for your website', badge: 'Available' },
      { icon: Instagram, iconColor: '#e1306c', label: 'Instagram', badge: 'Coming soon' },
      { icon: MessageCircle, iconColor: '#25d366', label: 'WhatsApp', badge: 'Coming soon' },
    ],
  },
  closing: {
    title: 'Build your store. Start selling today.',
    body: 'Create your mini-store, teach your seller your voice, and share your link. Try it out by chatting with it before you ever show it to a customer.',
    emailPlaceholder: 'you@email.com', emailAriaLabel: 'Email address',
    cta: 'Create my store', note: '7 days free · No credit card · Cancel anytime',
    ownerWinAlt: 'Store owner celebrating a sale at her laptop',
  },
  footer: {
    tagline: "Your store with an AI seller that closes sales by chat in your brand's voice, built for ecommerce in Colombia.",
    productHeading: 'Product',
    productLinks: ['Your store', 'How it sells', 'Its AI', 'Pricing', 'Create my store'],
    accountHeading: 'Account', login: 'Log in', signup: 'Create account',
    copyright: '© 2026 Zelora · Built to sell across LatAm', location: 'Bogotá, Colombia',
  },
  langToggleAriaLabel: 'Switch language',
};

export const LANDING_CONTENT: Record<Lang, LandingCopy> = { es, en };
