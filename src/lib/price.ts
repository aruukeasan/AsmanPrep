import { prices } from '../config';
import type { Package } from '../data';
import { fmt, useI18n } from '../i18n/context';
import { formatPrice } from './format';

/** Returns { amount, unit } labels for a package in the current language. */
export function usePriceLabel() {
  const { t } = useI18n();
  return (pkg: Package) => {
    if (pkg.unit === 'free') return { amount: t.units.free, unit: '' };
    const unit =
      pkg.unit === 'pack'
        ? `${t.units.pack} · ${fmt(t.units.hours, { n: prices.oneOnOne.packSize })}`
        : t.units[pkg.unit];
    return { amount: formatPrice(pkg.price), unit };
  };
}
