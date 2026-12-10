import { currency } from '../config';

/** Non-breaking space: keeps "2 000 сом" together on one line. */
const NBSP = ' ';

/** Group digits with a (non-breaking) space: 2000 → "2 000". */
export function formatNumber(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** 2000 → "2 000 сом" */
export function formatPrice(n: number): string {
  return `${formatNumber(n)}${NBSP}${currency}`;
}
