import type { SectionId } from '../components/wallet/nexusPlan';

/** Who the money goes to. */
export interface TransferRecipient {
  name: string;
  phone: string;
}

/**
 * Router state carried through the transfer flow:
 * to whom → from where → how much → reason → done.
 * Each step adds its own fields and forwards the rest.
 */
export interface TransferFlowState {
  recipient?: TransferRecipient;
  sourceId?: string;
  /** Set when the source is a Nexus balance source rather than the card. */
  nexusSource?: SectionId;
  /** A single gift / credit picked inside the Nexus source — caps the amount. */
  subSource?: { id: string; label: string; max: number };
  amount?: number;
  /** Part above the source's balance, charged to the credit card. */
  cardTopUp?: { cardId?: string; amount: number };
  reason?: string;
}
