import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../../i18n/LanguageContext';
import { getVoucherNetwork, type NetworkBrand } from '../../mock/data/voucherNetworks.mock';
import type { UserVoucher } from '../../types/voucher.types';

/**
 * "Where this voucher works" bubbles — spec doc "אפיון: המותגים שהשובר עובד בהם".
 *
 * A voucher shows its issuer's brand (e.g. SWISH), not the chain the user
 * bought it for (e.g. Isrotel). Three bubbles float, loosely scattered, over
 * the card's bottom-left corner:
 *   1. the chain the user bought it for (largest, sits on the corner)
 *   2. one more chain (personalised; mocked as a stable pick per voucher)
 *   3. "+N" — the rest of the network
 *
 * Behaviour
 *   • Pops in with a short delay once the card has settled (initial load and
 *     after every swipe); vanishes instantly when a drag starts.
 *   • Each bubble bobs gently on its own rhythm.
 *   • Tapping ANY bubble opens the searchable "where it works" sheet.
 *   • Grab the bubbles and throw them → they keep gliding along the throw and
 *     evaporate (swell, blur, fade), then stay hidden for this voucher for the
 *     rest of the session. A short drag springs them back.
 */

/** Wait after the deck's spring before the bubbles pop (s). */
const SETTLE_DELAY = 0.35;
const STAGGER = 0.08;
/** How long a thrown cluster glides while it evaporates (s). */
const EVAPORATE = 0.5;

/**
 * Scattered layout, measured from the card's bottom-left corner: x to the
 * right, y DOWN from the bottom edge (negative = up into the card).
 *
 * A triangle on the corner: the big "bought for" bubble on top, a smaller
 * chain below-right, and the small "+N" overlapping the big one's lower left
 * (stacked above it).
 */
const SLOTS = [
  { size: 54, x: 30, y: -10, z: 2, bob: 3.2 },
  { size: 36, x: 68, y: 12, z: 1, bob: 2.7 },
  { size: 28, x: 10, y: 16, z: 3, bob: 3.6 },
] as const;

/** "+N" bubble — a soft slate, lighter than the navy ink. */
const MORE_BG = '#5b6b82';

/** Vouchers whose bubbles were flicked away — session-scoped. */
const dismissed = new Set<string>();

interface Props {
  userVoucher: UserVoucher;
  /** Centre card, not being dragged, not flipped. */
  visible: boolean;
}

export default function VoucherBrandCircles({ userVoucher, visible }: Props) {
  const { language } = useLanguage();
  const isHe = language === 'he';
  const reduce = useReducedMotion();
  const network = useMemo(() => getVoucherNetwork(userVoucher), [userVoucher]);
  const shown = network.brands.slice(0, 2);
  const more = network.brands.length - shown.length;

  const [isDismissed, setIsDismissed] = useState(() => dismissed.has(userVoucher.id));
  const [sheetOpen, setSheetOpen] = useState(false);

  // Grab-and-throw is tracked by hand with native listeners rather than
  // framer's drag: the bubbles live inside the deck card's own drag layer, and
  // framer's nested drag never delivered a drag end here. Stopping pointerdown
  // natively also keeps a press on a bubble from swiping or flipping the card.
  const clusterRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [grabbed, setGrabbed] = useState(false);
  const [evaporating, setEvaporating] = useState(false);
  /** True once a press has moved enough to count as a drag (eats the click). */
  const movedRef = useRef(false);

  useEffect(() => {
    const el = clusterRef.current;
    if (!el || evaporating) return;

    const down = (e: PointerEvent) => {
      e.stopPropagation();
      setGrabbed(true);
      movedRef.current = false;
      const x0 = x.get();
      const y0 = y.get();
      const sx = e.clientX;
      const sy = e.clientY;
      // Recent samples for the release velocity (px/s).
      let samples = [{ t: performance.now(), x: sx, y: sy }];

      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        if (!movedRef.current && Math.hypot(dx, dy) > 6) movedRef.current = true;
        x.set(x0 + dx);
        y.set(y0 + dy);
        const now = performance.now();
        samples.push({ t: now, x: ev.clientX, y: ev.clientY });
        samples = samples.filter((p) => now - p.t < 100);
      };

      const up = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        setGrabbed(false);
        if (!movedRef.current) return; // a plain tap — the click opens the sheet

        const first = samples[0];
        const dt = Math.max(16, performance.now() - first.t) / 1000;
        const vx = (ev.clientX - first.x) / dt;
        const vy = (ev.clientY - first.y) / dt;
        const dist = Math.hypot(ev.clientX - sx, ev.clientY - sy);

        if (dist > 70 || Math.hypot(vx, vy) > 600) {
          // Thrown: glide on along the throw while each bubble swells, blurs
          // and fades (see the grab layer) — they evaporate mid-flight.
          dismissed.add(userVoucher.id);
          setEvaporating(true);
          const glide = { duration: EVAPORATE, ease: [0.2, 0.8, 0.4, 1] as const };
          // A slow drag past the threshold still drifts a little onward.
          const carry = Math.hypot(vx, vy) > 200 ? 0.22 : 0;
          const ux = (ev.clientX - sx) / (dist || 1);
          const uy = (ev.clientY - sy) / (dist || 1);
          animate(x, x.get() + (carry ? vx * carry : ux * 60), glide);
          animate(y, y.get() + (carry ? vy * carry : uy * 60), glide).then(() => setIsDismissed(true));
        } else {
          const back = { type: 'spring', stiffness: 420, damping: 26 } as const;
          animate(x, 0, back);
          animate(y, 0, back);
        }
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };

    el.addEventListener('pointerdown', down);
    return () => el.removeEventListener('pointerdown', down);
  });

  const show = visible && !isDismissed;
  const label = isHe
    ? `השובר עובד ב-${network.brands.length} רשתות`
    : `Works at ${network.brands.length} chains`;

  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div
            key="cluster"
            ref={clusterRef}
            className="absolute left-0 bottom-0 z-20 w-0 h-0 touch-none"
            style={{ x, y, pointerEvents: evaporating ? 'none' : undefined }}
            exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.18 } }}
          >
            {[...shown, null].map((brand, i) => {
              const s = SLOTS[i];
              return (
                // Positioner: places the bubble and bobs it.
                <motion.div
                  key={brand?.id ?? 'more'}
                  className="absolute"
                  style={{
                    width: s.size,
                    height: s.size,
                    left: s.x - s.size / 2,
                    top: s.y - s.size / 2,
                    zIndex: s.z,
                  }}
                  animate={reduce ? undefined : { y: [0, -4, 0] }}
                  transition={
                    reduce
                      ? undefined
                      : { duration: s.bob, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }
                  }
                >
                  {/* Grab layer: shrinks the bubble while it's held; after a
                      throw it swells, blurs and fades out (evaporates). */}
                  <motion.div
                    className="w-full h-full"
                    animate={
                      evaporating
                        ? { scale: 1.35, opacity: 0, filter: 'blur(8px)' }
                        : { scale: grabbed ? 0.82 : 1, opacity: 1, filter: 'blur(0px)' }
                    }
                    transition={
                      evaporating
                        ? { duration: EVAPORATE * 0.85, ease: 'easeOut', delay: i * 0.05 }
                        : { type: 'spring', stiffness: 500, damping: 28 }
                    }
                  >
                  <motion.button
                    type="button"
                    aria-label={label}
                    onClick={() => {
                      if (movedRef.current) return; // end of a drag, not a tap
                      setSheetOpen(true);
                    }}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 480, damping: 20, delay: SETTLE_DELAY + i * STAGGER }
                    }
                    className="w-full h-full rounded-full ring-[3px] ring-white shadow-[0_4px_12px_rgba(10,37,64,0.28)] flex items-center justify-center overflow-hidden"
                    style={{ background: brand ? '#ffffff' : MORE_BG }}
                  >
                    {brand ? (
                      <img
                        src={brand.logo}
                        alt=""
                        draggable={false}
                        className="w-[74%] h-[74%] object-contain pointer-events-none"
                      />
                    ) : (
                      <span className="text-white text-[11px] font-bold tabular-nums" dir="ltr">
                        +{more}
                      </span>
                    )}
                  </motion.button>
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <NetworkSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        brands={network.brands}
        purchasedForId={network.purchasedFor.id}
        isHe={isHe}
      />
    </>
  );
}

/** "+N" sheet — the voucher's whole network, searchable. */
function NetworkSheet({
  open,
  onClose,
  brands,
  purchasedForId,
  isHe,
}: {
  open: boolean;
  onClose: () => void;
  brands: NetworkBrand[];
  purchasedForId: string;
  isHe: boolean;
}) {
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!open) setQ('');
  }, [open]);

  const needle = q.trim().toLowerCase();
  const list = needle
    ? brands.filter((b) => b.nameHe.includes(q.trim()) || b.name.toLowerCase().includes(needle))
    : brands;

  if (!open) return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[60] bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="fixed inset-x-0 bottom-0 z-[60] max-w-md mx-auto px-4 pb-6 pointer-events-none">
        <div
          dir={isHe ? 'rtl' : 'ltr'}
          className="pointer-events-auto bg-white rounded-[28px] shadow-2xl flex flex-col overflow-hidden animate-slide-up max-h-[78vh]"
        >
          <div className="flex-shrink-0 px-6 pt-3 pb-3">
            <div className="flex justify-center pb-4">
              <div className="w-10 h-1.5 bg-border rounded-full" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-text-primary leading-tight">
                  {isHe ? 'איפה השובר עובד' : 'Where this voucher works'}
                </h2>
                <p className="text-sm text-text-secondary mt-0.5">
                  {isHe ? `${brands.length} רשתות` : `${brands.length} chains`}
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label={isHe ? 'סגירה' : 'Close'}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full bg-surface active:bg-border transition-colors flex-shrink-0"
              >
                <span className="material-symbols-rounded text-text-primary" style={{ fontSize: 20 }}>
                  close
                </span>
              </button>
            </div>

            <label className="mt-4 flex items-center gap-2 h-11 px-3.5 rounded-2xl bg-surface">
              <span className="material-symbols-rounded text-text-secondary" style={{ fontSize: 20 }}>
                search
              </span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={isHe ? 'חיפוש רשת' : 'Search chains'}
                className="flex-1 bg-transparent outline-none text-[15px] text-text-primary placeholder:text-text-secondary"
              />
            </label>
          </div>

          <div className="overflow-y-auto px-6 pb-6">
            {list.length === 0 ? (
              <p className="text-sm text-text-secondary text-center py-8">
                {isHe ? 'השובר לא עובד ברשת הזו' : 'This voucher doesn’t work there'}
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {list.map((b) => (
                  <li key={b.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-10 h-10 rounded-full bg-white ring-1 ring-border flex items-center justify-center overflow-hidden flex-shrink-0">
                      <img src={b.logo} alt="" className="w-[78%] h-[78%] object-contain" />
                    </span>
                    <span className="flex-1 text-[15px] font-medium text-text-primary">
                      {isHe ? b.nameHe : b.name}
                    </span>
                    {b.id === purchasedForId && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#0a2540]/[0.07] text-[#0a2540]">
                        {isHe ? 'קנית בשבילה' : 'Bought for'}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
