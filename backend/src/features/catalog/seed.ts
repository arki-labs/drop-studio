import { orThrow } from '@arki/failure';

import type { ProductRepository } from './repository';
import type { NewProduct } from './types';
import { productIdFactory } from './ids';

type SeedProduct = Omit<NewProduct, 'id'>;

/**
 * The Fathom Goods launch catalog. Coastal maker brand: ceramics, textiles,
 * enamelware, leather and paper goods. Prices in EUR cents.
 *
 * Phase 3 replaces this with records extracted from the brand's supplier PDFs;
 * until then the seed is what the AI will be measured against.
 */
export const FATHOM_PRODUCTS: readonly SeedProduct[] = [
  {
    slug: 'tidal-mug',
    name: 'Tidal Mug',
    tagline: 'A stoneware mug glazed in the colour of low tide.',
    description:
      'Wheel-thrown stoneware with a reactive sea-green glaze that breaks over the rim. Holds 350 ml. Dishwasher safe, microwave safe, better with a window.',
    category: 'ceramics',
    priceCents: 3200,
    material: 'Stoneware, reactive glaze',
    colorway: 'Low tide',
    stock: 48,
    attributes: { dimensions: '9 × 8.5 cm', weightGrams: 380, care: 'Dishwasher safe', madeIn: 'Portugal' },
  },
  {
    slug: 'harbour-bowl',
    name: 'Harbour Bowl',
    tagline: 'Deep enough for soup, wide enough for sharing.',
    description:
      'A generous serving bowl with an unglazed foot and a satin interior. Each one carries the slight ripple of the wheel.',
    category: 'ceramics',
    priceCents: 5400,
    material: 'Stoneware, satin glaze',
    colorway: 'Chalk',
    stock: 22,
    attributes: { dimensions: '24 × 9 cm', weightGrams: 1100, care: 'Hand wash recommended', madeIn: 'Portugal' },
  },
  {
    slug: 'kelp-planter',
    name: 'Kelp Planter',
    tagline: 'Matte black, drainage hole, no fuss.',
    description: 'A straight-sided planter with a saucer that actually fits. Fired dark so the greens pop.',
    category: 'ceramics',
    priceCents: 4100,
    material: 'Black stoneware',
    colorway: 'Kelp',
    stock: 15,
    attributes: { dimensions: '15 × 14 cm', weightGrams: 900, madeIn: 'Portugal' },
  },
  {
    slug: 'north-sea-throw',
    name: 'North Sea Throw',
    tagline: 'Lambswool, loom-woven, heavier than it looks.',
    description:
      'A 130 × 180 cm throw in undyed and indigo lambswool with a hand-knotted fringe. Warm on a cold deck, warmer on a sofa.',
    category: 'textiles',
    priceCents: 14900,
    material: '100% lambswool',
    colorway: 'Indigo / undyed',
    stock: 12,
    attributes: { dimensions: '130 × 180 cm', weightGrams: 1250, care: 'Dry clean', madeIn: 'Scotland' },
  },
  {
    slug: 'deckhand-tea-towel-set',
    name: 'Deckhand Tea Towel Set',
    tagline: 'Three linen towels that get better with every wash.',
    description: 'Heavyweight washed linen in three stripes. Hanging loop, mitred corners, no printing to fade.',
    category: 'textiles',
    priceCents: 3900,
    material: 'Washed European linen',
    colorway: 'Rope / slate / sand',
    stock: 60,
    attributes: { dimensions: '50 × 70 cm each', care: 'Machine wash 40°', madeIn: 'Lithuania' },
  },
  {
    slug: 'waxed-canvas-apron',
    name: 'Waxed Canvas Apron',
    tagline: 'For the kitchen, the kiln or the boat.',
    description: 'Cross-back straps, two deep pockets, brass rivets. The wax finish sheds water and softens with age.',
    category: 'textiles',
    priceCents: 8900,
    material: 'Waxed cotton canvas, brass',
    colorway: 'Olive',
    stock: 25,
    attributes: { care: 'Spot clean, re-wax yearly', madeIn: 'United Kingdom' },
  },
  {
    slug: 'galley-enamel-plate',
    name: 'Galley Enamel Plate',
    tagline: 'The plate that survived every picnic since 1950.',
    description:
      'Steel core, vitreous enamel, navy rim. Stackable, unbreakable in practice, chips with character in theory.',
    category: 'enamelware',
    priceCents: 1800,
    material: 'Enamelled steel',
    colorway: 'White / navy rim',
    stock: 120,
    attributes: { dimensions: '26 cm', weightGrams: 320, care: 'Dishwasher safe', madeIn: 'Poland' },
  },
  {
    slug: 'galley-enamel-mug',
    name: 'Galley Enamel Mug',
    tagline: 'Light, loud when dropped, impossible to lose.',
    description:
      'A 300 ml enamel mug with a rolled rim and a navy handle. Pairs with the plate; survives the campfire.',
    category: 'enamelware',
    priceCents: 1400,
    material: 'Enamelled steel',
    colorway: 'White / navy',
    stock: 140,
    attributes: { dimensions: '8 × 8 cm', weightGrams: 150, madeIn: 'Poland' },
  },
  {
    slug: 'lantern-enamel-pitcher',
    name: 'Lantern Pitcher',
    tagline: 'One and a half litres of water, flowers or cutlery.',
    description:
      'A tall enamel pitcher with a generous lip. Doubles as a vase, a utensil holder, or a very light lantern base.',
    category: 'enamelware',
    priceCents: 3600,
    material: 'Enamelled steel',
    colorway: 'Slate',
    stock: 30,
    attributes: { dimensions: '22 × 14 cm', weightGrams: 520, madeIn: 'Poland' },
  },
  {
    slug: 'ropewalk-belt',
    name: 'Ropewalk Belt',
    tagline: 'Full-grain bridle leather, solid brass buckle.',
    description: 'Cut from a single hide, edges burnished by hand. It will outlast the trousers.',
    category: 'leather',
    priceCents: 7900,
    material: 'Full-grain bridle leather, brass',
    colorway: 'Tan',
    stock: 18,
    attributes: { dimensions: '3.5 cm wide', care: 'Condition twice a year', madeIn: 'United Kingdom' },
  },
  {
    slug: 'logbook-a5',
    name: 'Logbook A5',
    tagline: 'Dot grid, lay-flat binding, 192 pages of good paper.',
    description:
      'Section-sewn so it opens flat, with 100 gsm paper that takes fountain pen without bleed. Linen cover, ribbon marker.',
    category: 'paper',
    priceCents: 2400,
    material: '100 gsm paper, linen cover',
    colorway: 'Slate',
    stock: 80,
    attributes: { dimensions: '14.8 × 21 cm', weightGrams: 310, madeIn: 'Germany' },
  },
  {
    slug: 'tide-table-print',
    name: 'Tide Table Print',
    tagline: 'A year of tides for the harbour you love, printed in two inks.',
    description:
      'Risograph print on recycled stock, A3. Choose the harbour at checkout; the chart is generated from the real tide table.',
    category: 'paper',
    priceCents: 4500,
    material: 'Risograph on recycled paper',
    colorway: 'Teal / fluorescent orange',
    stock: 40,
    attributes: { dimensions: '29.7 × 42 cm', madeIn: 'Netherlands' },
  },
];

/** Insert the catalog if the table is empty. Returns how many rows were added. */
export async function seedCatalog(repo: ProductRepository): Promise<number> {
  if ((await repo.count()) > 0) return 0;
  // A fresh id that fails to generate is a bug, not a business outcome.
  return repo.insertMany(FATHOM_PRODUCTS.map(product => ({ ...product, id: orThrow(productIdFactory.create()) })));
}
