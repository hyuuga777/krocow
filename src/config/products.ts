export type SpriteBox = readonly [x: number, y: number, w: number, h: number];

export interface NutritionRow {
  readonly label: string;
  readonly value: string;
  readonly emphasize?: boolean;
}

export interface FlavorProduct {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly bitIndex: number;
  readonly barBox: SpriteBox;
  readonly singlePriceCents: number;
  readonly servingSizeLabel: string;
  readonly weightLabel: string;
  readonly ingredients: string;
  readonly barcode: string;
  readonly nutrition: readonly NutritionRow[];
}

export interface InsideStep {
  readonly heading: readonly string[] | null;
  readonly captionHtml: string;
}

export const BRAND = {
  name: 'KROCO KAR',
  tagline: 'PRENSADA, NÃO ASSADA',
  currencySymbol: 'R$ ',
  storageKey: 'krocokar_demo_cart_v1',
  demoCheckoutDisclaimer:
    'Esta é uma loja de demonstração local interativa. Nenhum pagamento é processado, nenhum pedido externo é enviado e nenhum dado pessoal é coletado.',
} as const;

export const PRICING = {
  singleBagCents: 1490,
  threePackCents: 3720,
  threePackSize: 3,
  get threePackRegularCents(): number {
    return this.singleBagCents * this.threePackSize;
  },
  get threePackSavingsCents(): number {
    return this.threePackRegularCents - this.threePackCents;
  },
} as const;

export const SPRITE_SHEET = {
  url: '/media/stride-sprite.png',
  width: 2688,
  height: 1520,
  barPad: 4,
  bitPad: 0,
  bitBoxes: [
    [650, 1090, 340, 305],
    [110, 1125, 280, 255],
    [1175, 1110, 320, 285],
    [1680, 1085, 380, 305],
    [2280, 1095, 250, 295],
  ] as readonly SpriteBox[],
} as const;

export const INTRO_MEDIA_URL = '/media/stride-intro.mp4';

const STANDARD_NUTRITION: readonly NutritionRow[] = [
  { label: 'Calorias', value: '210', emphasize: true },
  { label: 'Proteínas', value: '12 g', emphasize: true },
  { label: 'Gorduras totais', value: '9 g' },
  { label: 'Carboidratos', value: '22 g' },
  { label: 'Fibras', value: '6 g' },
  { label: 'Açúcares', value: '8 g' },
  { label: 'Sal', value: '0,2 g' },
];

export const FLAVORS: readonly FlavorProduct[] = [
  {
    id: 'peanut-cocoa',
    name: 'Envelopamento Total',
    color: '#b79474',
    bitIndex: 1,
    barBox: [98, 145, 403, 849],
    singlePriceCents: PRICING.singleBagCents,
    servingSizeLabel: 'Porção de 1 barra (50 g)',
    weightLabel: '50 G',
    ingredients: 'Amendoim, aveia, tâmaras, cacau, proteína de ervilha, sal marinho.',
    barcode: '5 060 4120 031 8',
    nutrition: STANDARD_NUTRITION,
  },
  {
    id: 'berry-oat',
    name: 'PPF Proteção Pintura',
    color: '#ab9ac4',
    bitIndex: 0,
    barBox: [620, 145, 402, 849],
    singlePriceCents: PRICING.singleBagCents,
    servingSizeLabel: 'Porção de 1 barra (50 g)',
    weightLabel: '50 G',
    ingredients: 'Aveia, mirtilos, framboesas, tâmaras, proteína de ervilha, amêndoas.',
    barcode: '5 060 4121 038 8',
    nutrition: STANDARD_NUTRITION,
  },
  {
    id: 'salted-caramel',
    name: 'Películas Antivandalismo',
    color: '#d1ad6c',
    bitIndex: 2,
    barBox: [1137, 145, 402, 849],
    singlePriceCents: PRICING.singleBagCents,
    servingSizeLabel: 'Porção de 1 barra (50 g)',
    weightLabel: '50 G',
    ingredients: 'Tâmaras, castanha-de-caju, aveia, proteína de ervilha, sal marinho, baunilha.',
    barcode: '5 060 4122 045 8',
    nutrition: STANDARD_NUTRITION,
  },
  {
    id: 'mint-chip',
    name: 'Multimídia',
    color: '#94bdb4',
    bitIndex: 3,
    barBox: [1661, 145, 402, 849],
    singlePriceCents: PRICING.singleBagCents,
    servingSizeLabel: 'Porção de 1 barra (50 g)',
    weightLabel: '50 G',
    ingredients: 'Aveia, chocolate amargo, amêndoas, proteína de ervilha, óleo de hortelã.',
    barcode: '5 060 4123 052 8',
    nutrition: STANDARD_NUTRITION,
  },
  {
    id: 'strawberry',
    name: 'Estética',
    color: '#d396a7',
    bitIndex: 4,
    barBox: [2184, 145, 403, 849],
    singlePriceCents: PRICING.singleBagCents,
    servingSizeLabel: 'Porção de 1 barra (50 g)',
    weightLabel: '50 G',
    ingredients: 'Aveia, morangos, tâmaras, castanha-de-caju, proteína de ervilha, limão.',
    barcode: '5 060 4124 059 8',
    nutrition: STANDARD_NUTRITION,
  },
];

export const DEFAULT_FLAVOR_INDEX = 1; // PPF Proteção Pintura

export const INSIDE_STEPS: readonly InsideStep[] = [
  { heading: ['Comida de', 'verdade'], captionHtml: 'Aveia, castanhas, frutas.<br>Nada que você não reconheça.' },
  { heading: ['Prensada,', 'não assada'], captionHtml: 'Ingredientes reais.<br>Energia limpa.' },
  { heading: ['Embalada', 'no mesmo dia'], captionHtml: 'Prensada a frio de manhã.<br>Selada antes do meio-dia.' },
  { heading: null, captionHtml: '12g de proteína vegetal.<br>Sem queda de energia.' },
];

export const SECTION_IDS = ['flavors', 'inside', 'shop', 'range'] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export function formatMoney(cents: number): string {
  return `${BRAND.currencySymbol}${(cents / 100).toFixed(2).replace('.', ',')}`;
}

export function getFlavorById(id: string): FlavorProduct | undefined {
  return FLAVORS.find((flavor) => flavor.id === id);
}

export function getFlavorIndexById(id: string): number {
  return FLAVORS.findIndex((flavor) => flavor.id === id);
}
