/**
 * Mock "where this voucher works" data for the brand-circles prototype
 * (spec doc: "אפיון: המותגים שהשובר עובד בהם").
 *
 * A gift voucher carries its issuer's brand (e.g. SWISH) but is redeemed in
 * many chains. Until the backend exposes that list, each voucher gets a
 * stable, id-derived network from the pool below.
 */
import type { UserVoucher } from '../../types/voucher.types';

export interface NetworkBrand {
  id: string;
  name: string;
  nameHe: string;
  logo: string;
}

const POOL: NetworkBrand[] = [
  { id: 'isrotel', name: 'Isrotel', nameHe: 'ישרוטל', logo: '/brands/isrotel.png' },
  { id: 'aroma', name: 'Aroma', nameHe: 'ארומה', logo: '/brands/aroma.png' },
  { id: 'castro', name: 'Castro Home', nameHe: 'קסטרו הום', logo: '/brands/castro-home.png' },
  { id: 'fox', name: 'Fox', nameHe: 'פוקס', logo: '/brands/fox.png' },
  { id: 'hm', name: 'H&M', nameHe: 'H&M', logo: '/brands/hm.png' },
  { id: 'superpharm', name: 'Super-Pharm', nameHe: 'סופר-פארם', logo: '/brands/superpharm.png' },
  { id: 'ksp', name: 'KSP', nameHe: 'KSP', logo: '/brands/ksp.png' },
  { id: 'shufersal', name: 'Shufersal', nameHe: 'שופרסל', logo: '/brands/shufersal.png' },
  { id: 'cinema-city', name: 'Cinema City', nameHe: 'סינמה סיטי', logo: '/brands/cinema-city.png' },
  { id: 'mcdonalds', name: "McDonald's", nameHe: "מקדונלד'ס", logo: '/brands/mcdonalds.png' },
  { id: 'holmesplace', name: 'Holmes Place', nameHe: 'הולמס פלייס', logo: '/brands/holmesplace.png' },
  { id: 'mango', name: 'Mango', nameHe: 'מנגו', logo: '/brands/mango.png' },
  { id: 'samsung', name: 'Samsung', nameHe: 'סמסונג', logo: '/brands/samsung.png' },
  { id: 'rami-levy', name: 'Rami Levy', nameHe: 'רמי לוי', logo: '/brands/rami-levy.png' },
  { id: 'carrefour', name: 'Carrefour', nameHe: 'קרפור', logo: '/brands/carrefour.png' },
  { id: 'foot-locker', name: 'Foot Locker', nameHe: 'פוט לוקר', logo: '/brands/foot-locker.png' },
  { id: 'american-eagle', name: 'American Eagle', nameHe: 'אמריקן איגל', logo: '/brands/american-eagle.png' },
  { id: 'yves-rocher', name: 'Yves Rocher', nameHe: 'איב רושה', logo: '/brands/yves-rocher.png' },
  { id: 'magnolia', name: 'Magnolia', nameHe: 'מגנוליה', logo: '/brands/magnolia.png' },
  { id: 'intima', name: 'Intima', nameHe: 'אינטימה', logo: '/brands/intima.png' },
  { id: 'billabong', name: 'Billabong', nameHe: 'בילבונג', logo: '/brands/billabong.png' },
  { id: 'golf', name: 'Golf', nameHe: 'גולף', logo: '/brands/golf.png' },
  { id: 'sacks', name: 'Sacks', nameHe: 'סאקס', logo: '/brands/sacks.png' },
  { id: 'hoodis', name: 'Hoodies', nameHe: 'הודיס', logo: '/brands/hoodis.png' },
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export interface VoucherNetwork {
  /** The chain the user bought the voucher for — always the first circle. */
  purchasedFor: NetworkBrand;
  /** Every chain the voucher works in, `purchasedFor` first. */
  brands: NetworkBrand[];
}

/**
 * Stable mock network for a voucher. The "bought for" brand is the voucher's
 * own merchant when it's in the pool, else an id-derived pick; the network
 * size is 8–24 chains (capped by the pool).
 */
export function getVoucherNetwork(uv: UserVoucher): VoucherNetwork {
  const h = hash(uv.id);
  const merchant = uv.voucher.merchantName.toLowerCase();
  const purchasedFor =
    POOL.find((b) => merchant.includes(b.id.replace('-', ' ')) || merchant.includes(b.name.toLowerCase())) ??
    POOL[h % POOL.length];

  const rest = POOL.filter((b) => b.id !== purchasedFor.id);
  // Deterministic shuffle so each voucher has its own mix and order.
  const shuffled = [...rest].sort((a, b) => hash(uv.id + a.id) - hash(uv.id + b.id));
  const size = 8 + (h % (POOL.length - 7));
  return { purchasedFor, brands: [purchasedFor, ...shuffled.slice(0, size - 1)] };
}
