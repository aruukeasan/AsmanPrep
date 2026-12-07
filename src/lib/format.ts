import { currency } from '../config';

/** Group digits with a space: 2000 → "2 000". Uses a regular space (not NBSP) for consistency. */
export function formatNumber(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** 2000 → "2 000 сом" */
export function formatPrice(n: number): string {
  return `${formatNumber(n)} ${currency}`;
}
