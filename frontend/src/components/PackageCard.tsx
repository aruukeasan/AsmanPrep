import type { ReactNode } from 'react';
import type { Package } from '../data';
import { useLocalize } from '../i18n/context';
import { usePriceLabel } from '../lib/price';
import Badge from './ui/Badge';
import Card from './ui/Card';
import Icon from './Icon';

export default function PackageCard({
  pkg,
  badge,
  action,
  compact,
}: {
  pkg: Package;
  badge?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  const l = useLocalize();
  const priceLabel = usePriceLabel();
  const { amount, unit } = priceLabel(pkg);
  const features = compact ? pkg.features.slice(0, 3) : pkg.features;

  return (
    <Card highlight={pkg.popular} className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-slate-900">{l(pkg.name)}</h3>
        {badge && <Badge tone="brand">{badge}</Badge>}
      </div>
      <p className="mt-1 text-sm text-slate-600">{l(pkg.description)}</p>
      <p className="mt-4">
        <span className="text-3xl font-extrabold tracking-tight whitespace-nowrap text-slate-900">
          {amount}
        </span>
        {unit && <span className="ml-1.5 text-sm text-slate-500">{unit}</span>}
      </p>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-700">
        {features.map((f) => (
          <li key={f.ru} className="flex gap-2">
            <Icon name="check" className="text-brand-600 mt-0.5 size-4 shrink-0" />
            {l(f)}
          </li>
        ))}
      </ul>
      {action && <div className="mt-6">{action}</div>}
    </Card>
  );
}
