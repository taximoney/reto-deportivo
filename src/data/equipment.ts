import { type ActivityType, CALORIE_ACCENT, SPORT_META } from '../types/challenge';

export type GearCategory = ActivityType | 'relojes';

export interface GearItem {
  id: string;
  title: string;
  category: GearCategory;
  /** Short honest reason why it helps (1 line) */
  reason: string;
  /** Approximate price hint, e.g. "~45 €" */
  priceHint: string;
  /** Store button label, e.g. "Amazon", "Decathlon" */
  storeLabel: string;
  /** Full affiliate URL (https://...) */
  url: string;
  /** Optional square product photo URL */
  imageUrl?: string;
}

export interface GuideArticle {
  id: string;
  title: string;
  summary: string;
  category: GearCategory | 'general';
  readTime: string;
  points: string[];
}

export const GEAR_CATEGORY_META: Record<
  GearCategory,
  { label: string; color: string; hint: string }
> = {
  bici: {
    label: SPORT_META.bici.label,
    color: SPORT_META.bici.color,
    hint: 'Luces, cascos, soportes y accesorios para sumar km con seguridad.',
  },
  caminata: {
    label: SPORT_META.caminata.label,
    color: SPORT_META.caminata.color,
    hint: 'Calzado cómodo, calcetines antiampollas y mochilas ligeras.',
  },
  correr: {
    label: SPORT_META.correr.label,
    color: SPORT_META.correr.color,
    hint: 'Zapatillas de entrenamiento, chalecos reflectantes y cinturones.',
  },
  cinta: {
    label: SPORT_META.cinta.label,
    color: SPORT_META.cinta.color,
    hint: 'Cintas plegables, alfombrillas protectoras y ventilación para casa.',
  },
  relojes: {
    label: 'Relojes y kcal',
    color: CALORIE_ACCENT,
    hint: 'Relojes GPS y pulseras para registrar distancia y calorías con fiabilidad.',
  },
};

/**
 * Añade aquí tus productos reales cuando tengas enlaces de afiliado (Amazon, Decathlon, etc.).
 * Ejemplo:
 * {
 *   id: 'reloj-gps-basico',
 *   title: 'Reloj GPS deportivo',
 *   category: 'relojes',
 *   reason: 'Mide distancia y calorías con buena autonomía sin pagar de más.',
 *   priceHint: '~120 €',
 *   storeLabel: 'Amazon',
 *   url: 'https://tu-enlace-de-afiliado',
 * }
 */
export const EQUIPMENT_ITEMS: GearItem[] = [];

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    id: 'reto-realista',
    title: 'Cómo fijar un reto anual sin abandonar en febrero',
    summary: 'La clave no es apuntar alto el primer día, sino elegir una media diaria asumible.',
    category: 'general',
    readTime: '2 min',
    points: [
      'Empieza mirando cuántos días reales puedes entrenar a la semana, no tu semana perfecta.',
      '2.000 km al año son unos 5,5 km al día: puedes compensar días flojos con una ruta en bici el fin de semana.',
      'Usa la pestaña Meses con el modo «Recalculado» para ver enseguida si una semana extra te da margen.',
      'Si empiezas a mitad de diciembre o en otro mes, ajusta las fechas en el reto: la app prorratea el objetivo automáticamente.',
    ],
  },
  {
    id: 'combinar-deportes',
    title: 'Caminar, correr, bici o cinta: cómo combinarlos',
    summary: 'Variar de actividad reduce el cansancio y hace que sea mucho más fácil ser constante.',
    category: 'caminata',
    readTime: '2 min',
    points: [
      'Alternar carrera con caminata rápida o bici cuida las articulaciones y te ayuda a sumar volumen sin sobrecargar.',
      'La cinta es perfecta cuando llueve, hace frío o tienes solo 25 minutos en casa.',
      'Puedes registrar decimales exactos (por ejemplo 8,25 km) escribiendo con coma o con punto.',
    ],
  },
  {
    id: 'medir-calorias',
    title: 'Cómo usar el seguimiento de calorías con cabeza',
    summary: 'Las kcal son una estimación útil para comparar semanas, no un número exacto al milímetro.',
    category: 'relojes',
    readTime: '2 min',
    points: [
      'Usa siempre el mismo reloj, pulsera o máquina (como la cinta) para que la tendencia sea coherente.',
      'En RetosFit puedes guardar sesiones solo con calorías, solo con kilómetros o con ambos a la vez.',
      'Crea un reto paralelo de calorías en la pestaña Retos si te motiva ver tu gasto energético mensual.',
    ],
  },
  {
    id: 'instalar-movil',
    title: 'Cómo añadir RetosFit a la pantalla de inicio del móvil',
    summary: 'Úsala a pantalla completa y con su icono, sin pasar por tiendas ni crear cuenta.',
    category: 'general',
    readTime: '1 min',
    points: [
      'En iPhone (Safari): pulsa el botón Compartir y elige «Añadir a pantalla de inicio».',
      'En Android (Chrome): pulsa el menú (⋮) y elige «Instalar aplicación» o «Añadir a pantalla de inicio».',
      'Tus datos se guardan solo en tu móvil de forma privada; de vez en cuando puedes guardar una copia JSON desde Ajustes.',
    ],
  },
];
