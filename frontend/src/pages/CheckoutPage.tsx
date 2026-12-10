import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import DemoQR from '../components/DemoQR';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import TutorAvatar from '../components/TutorAvatar';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Checkbox from '../components/ui/Checkbox';
import ChoiceGroup from '../components/ui/ChoiceGroup';
import Input from '../components/ui/Input';
import { prices } from '../config';
import { diagnosticQuestionsFor, useContent } from '../content/context';
import { groupPrice, recommendGroup, tutorHourlyRate, type Group, type PackageId } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { formatPrice } from '../lib/format';
import { useGroupLabels } from '../lib/groups';
import { scoreDiagnostic } from '../lib/scoring';
import { useApp } from '../state/context';
import type { Purchase } from '../state/types';

const METHODS = ['qr', 'elsom', 'mbank', 'odengi', 'card'] as const;
type Method = (typeof METHODS)[number];
type Billing = 'month' | 'season';

const isPhone = (v: string) => /^(\+?996|0)\d{9}$/.test(v.replace(/[\s()-]/g, ''));

/** Small brand-neutral marks for payment methods (initials, not real logos). */
const methodMark: Record<Method, { text: string; className: string }> = {
  qr: { text: 'QR', className: 'bg-slate-900 text-white' },
  elsom: { text: 'Эл', className: 'bg-amber-100 text-amber-800' },
  mbank: { text: 'M', className: 'bg-emerald-100 text-emerald-800' },
  odengi: { text: 'O!', className: 'bg-fuchsia-100 text-fuchsia-800' },
  card: { text: '•••', className: 'bg-sky-100 text-sky-800' },
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function Success({
  purchase,
  title,
  detail,
}: {
  purchase: Purchase;
  title: string;
  detail?: string;
}) {
  const { t } = useI18n();
  const C = t.checkout;
  return (
    <Container className="max-w-xl py-10 sm:py-16">
      <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-3 text-center text-sm font-bold text-amber-900">
        {C.successDemo}
      </div>
      <Card className="mt-4 text-center" role="status">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Icon name="check" className="size-8" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{C.successTitle}</h1>
        <dl className="mt-5 divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 py-2 text-left">
          <Row label={C.orderId} value={purchase.orderId} />
          <Row label={C.package} value={title} />
          {detail && <Row label={C.schedule} value={detail} />}
          <Row label={C.method} value={C.methods[purchase.method as Method]} />
          <Row label={C.paid} value={formatPrice(purchase.amount)} />
        </dl>
        <div className="mt-6 text-left">
          <p className="font-bold text-slate-900">{C.nextTitle}</p>
          <ol className="mt-2 space-y-2 text-sm text-slate-700">
            {C.nextSteps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="bg-brand-100 text-brand-800 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button to="/dashboard">{C.toDashboard}</Button>
          <Button to="/" variant="secondary">
            {C.toHome}
          </Button>
        </div>
      </Card>
    </Container>
  );
}

export default function CheckoutPage() {
  const { packageId = '' } = useParams();
  const [params] = useSearchParams();
  const { t } = useI18n();
  const l = useLocalize();
  const C = t.checkout;
  const labels = useGroupLabels();
  const { state, update } = useApp();
  const content = useContent();
  const { groupsById, packagesById, tutorsById } = content;

  const [billing, setBilling] = useState<Billing>('month');
  const [installments, setInstallments] = useState(false);
  const [method, setMethod] = useState<Method | ''>('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ method?: string; phone?: string }>({});
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState<Purchase | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pkg = packagesById[packageId as PackageId];

  // Resolve what exactly is being bought.
  const isGroup = pkg?.id === 'group' || pkg?.id === 'group-regions';
  let group: Group | undefined;
  if (pkg && isGroup) {
    const requested = groupsById[params.get('group') ?? ''];
    const fits = requested && Boolean(requested.regions) === (pkg.id === 'group-regions');
    const diagnosticQuestions = state.diagnostic?.finishedAt
      ? diagnosticQuestionsFor(state.diagnostic, content)
      : null;
    const predicted =
      state.diagnostic && diagnosticQuestions
        ? scoreDiagnostic(state.diagnostic.answers, diagnosticQuestions).point
        : 140;
    group = fits
      ? requested
      : pkg.id === 'group-regions'
        ? content.groups.find((g) => g.regions)
        : recommendGroup(content.groups, predicted);
  }
  const tutor =
    pkg?.id === 'one-on-one'
      ? (tutorsById[params.get('tutor') ?? ''] ?? tutorsById.aibek ?? content.tutors[0])
      : group
        ? tutorsById[group.tutorId]
        : undefined;

  // Unknown package, or nothing to buy right now (e.g. no open group or no tutor).
  if (!pkg || (isGroup && !group) || (pkg.id === 'one-on-one' && !tutor)) {
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{C.unknown}</h1>
        <Button to="/packages" className="mt-6">
          {t.nav.packages}
        </Button>
      </Container>
    );
  }

  if (pkg.id === 'free') {
    return (
      <Container className="max-w-xl py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{C.freeTitle}</h1>
        <p className="mt-2 text-slate-600">{C.freeText}</p>
        <Button to="/diagnostic" className="mt-6">
          {t.landing.heroCta}
        </Button>
      </Container>
    );
  }

  const monthly = group ? groupPrice(group) : 0;
  const hourly = tutor ? tutorHourlyRate(tutor) : 0;
  const total =
    pkg.id === 'pass'
      ? pkg.price
      : pkg.id === 'one-on-one'
        ? hourly * prices.oneOnOne.packSize
        : billing === 'season'
          ? monthly * prices.seasonMonths
          : monthly;

  const canInstall = pkg.id === 'pass' || (isGroup && billing === 'season');
  const parts = pkg.id === 'pass' ? 2 : prices.seasonMonths;
  const useInstallments = canInstall && installments;
  const dueToday = useInstallments ? Math.ceil(total / parts) : total;
  const title = group ? `${l(pkg.name)} · ${labels.name(group)}` : l(pkg.name);
  const scheduleText = group
    ? `${labels.schedule(group)} · ${t.teachingLang[group.language]}`
    : undefined;

  const pay = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!method) next.method = t.validation.choose;
    if ((method === 'elsom' || method === 'mbank' || method === 'odengi') && !isPhone(phone)) {
      next.phone = t.validation.phone;
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setProcessing(true);
    timer.current = window.setTimeout(() => {
      const purchase: Purchase = {
        packageId: pkg.id,
        method,
        amount: dueToday,
        installments: useInstallments,
        orderId: `AP-${Date.now().toString().slice(-6)}`,
        paidAt: new Date().toISOString(),
      };
      update({ purchase });
      setProcessing(false);
      setDone(purchase);
      window.scrollTo({ top: 0 });
    }, 1200);
  };

  if (done) return <Success purchase={done} title={title} detail={scheduleText} />;

  return (
    <Container className="py-8 sm:py-12">
      <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900">
        <Icon name="info" className="size-4 shrink-0" />
        {C.demoBanner}
      </p>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900">{C.title}</h1>

      <form
        noValidate
        onSubmit={pay}
        className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start"
      >
        <div className="min-w-0 space-y-6">
          {/* Billing period (groups only) */}
          {isGroup && (
            <Card>
              <ChoiceGroup
                legend={C.billing}
                name="billing"
                value={billing}
                onChange={(v) => setBilling(v)}
                options={[
                  {
                    value: 'month',
                    label: `${C.monthly} · ${formatPrice(monthly)}`,
                    hint: C.monthlyHint,
                  },
                  {
                    value: 'season',
                    label: `${fmt(C.season, { n: prices.seasonMonths })} · ${formatPrice(monthly * prices.seasonMonths)}`,
                    hint: C.seasonHint,
                  },
                ]}
              />
              {!canInstall && (
                <p className="mt-3 text-xs text-slate-500">✓ {C.installmentsAvailable}</p>
              )}
            </Card>
          )}

          {canInstall && (
            <Card>
              <Checkbox
                checked={installments}
                onChange={(e) => setInstallments(e.target.checked)}
                label={
                  <>
                    <span className="font-semibold text-slate-900">{C.installments}</span>
                    <span className="block text-slate-500">
                      {fmt(C.installmentsHint, {
                        n: parts,
                        amount: formatPrice(Math.ceil(total / parts)),
                      })}
                    </span>
                  </>
                }
              />
            </Card>
          )}

          {/* Payment method */}
          <Card>
            <fieldset
              className="min-w-0"
              aria-describedby={errors.method ? 'method-error' : undefined}
            >
              <legend className="text-lg font-bold text-slate-900">{C.method}</legend>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {METHODS.map((m) => (
                  <label
                    key={m}
                    className={cn(
                      'has-[:focus-visible]:outline-brand-600 flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                      method === m
                        ? 'border-brand-600 bg-brand-50'
                        : 'border-slate-200 hover:border-slate-300',
                      errors.method && !method && 'border-rose-400',
                    )}
                  >
                    <input
                      type="radio"
                      name="method"
                      value={m}
                      checked={method === m}
                      onChange={() => setMethod(m)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold',
                        methodMark[m].className,
                      )}
                    >
                      {methodMark[m].text}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-slate-900">{C.methods[m]}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {C.methodHints[m]}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.method && (
                <p id="method-error" className="mt-2 text-sm text-rose-700">
                  {errors.method}
                </p>
              )}
            </fieldset>

            {method === 'qr' && (
              <div className="mt-5 rounded-2xl bg-slate-50 p-5 text-center">
                <DemoQR seed={`${pkg.id}-${dueToday}`} label={C.qrDemo} />
                <p className="mt-3 text-sm font-medium text-slate-800">{C.qrScan}</p>
                <p className="text-xs text-slate-500">{C.qrDemo}</p>
              </div>
            )}
            {(method === 'elsom' || method === 'mbank' || method === 'odengi') && (
              <div className="mt-5">
                <Input
                  label={C.walletPhone}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+996 700 123 456"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                />
              </div>
            )}
            {method === 'card' && (
              <div className="mt-5 space-y-3">
                <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900">
                  <Icon name="lock" className="size-4 shrink-0" />
                  {C.cardDemo}
                </p>
                <div className="grid grid-cols-[1fr_7rem] gap-3">
                  <Input label={C.cardNumber} value="4000 •••• •••• 0000" disabled readOnly />
                  <Input label={C.cardExpiry} value="12/28" disabled readOnly />
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24">
          <Card>
            <h2 className="text-lg font-bold text-slate-900">{C.summary}</h2>
            <dl className="mt-3 divide-y divide-slate-100">
              <Row label={C.package} value={l(pkg.name)} />
              {group && <Row label={C.group} value={labels.name(group)} />}
              {scheduleText && <Row label={C.schedule} value={scheduleText} />}
            </dl>
            {tutor && (
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <TutorAvatar tutor={tutor} size="sm" />
                <div className="text-sm">
                  <p className="text-xs text-slate-500">{C.tutor}</p>
                  <p className="font-semibold text-slate-900">{tutor.name}</p>
                </div>
              </div>
            )}
            {group && (
              <p className="mt-3 text-xs text-slate-500">
                {labels.seats(group)} ·{' '}
                <Link to="/packages#groups" className="text-brand-700 font-semibold underline">
                  {C.changeGroup}
                </Link>
              </p>
            )}
            <dl className="mt-4 space-y-1 border-t border-slate-200 pt-4">
              <Row label={C.total} value={formatPrice(total)} />
              {useInstallments && (
                <Row
                  label={C.installments}
                  value={`${parts} × ${formatPrice(Math.ceil(total / parts))}`}
                />
              )}
              <div className="flex items-baseline justify-between pt-2">
                <dt className="font-bold text-slate-900">{C.dueToday}</dt>
                <dd className="text-2xl font-extrabold text-slate-900">{formatPrice(dueToday)}</dd>
              </div>
            </dl>
            <Button type="submit" size="lg" fullWidth className="mt-5" disabled={processing}>
              {processing ? (
                <>
                  <span
                    aria-hidden
                    className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                  {C.processing}
                </>
              ) : (
                fmt(C.pay, { amount: formatPrice(dueToday) })
              )}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Icon name="lock" className="size-3.5" />
              {C.secure}
            </p>
          </Card>
        </aside>
      </form>
    </Container>
  );
}
