import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import GroupCard from '../components/GroupCard';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import PackageCard from '../components/PackageCard';
import SectionHeading from '../components/SectionHeading';
import TutorCard from '../components/TutorCard';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { prices } from '../config';
import { useContent } from '../content/context';
import {
  groupPrice,
  type Package,
  type PackageId,
  type SubjectId,
  type TeachingLang,
} from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { formatPrice } from '../lib/format';
import { groupCheckoutPath, useGroupLabels } from '../lib/groups';

const SUBJECTS: { id: SubjectId; available: boolean }[] = [
  { id: 'math', available: true },
  { id: 'kyrgyz', available: false },
  { id: 'russian', available: false },
  { id: 'english', available: false },
];

type LangFilter = TeachingLang | 'all';

/** Pill-style toggle used by the filters (real buttons with aria-pressed). */
function FilterPill({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
        active
          ? 'border-brand-700 bg-brand-700 text-white'
          : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400',
        disabled &&
          'cursor-not-allowed border-dashed bg-slate-50 text-slate-500 hover:border-slate-300',
      )}
    >
      {children}
    </button>
  );
}

export default function PackagesPage() {
  const { t } = useI18n();
  const P = t.packages;
  const l = useLocalize();
  const labels = useGroupLabels();
  const { groups, packages, tutors } = useContent();
  const [params, setParams] = useSearchParams();

  const subject = (SUBJECTS.find((s) => s.id === params.get('subject'))?.id ?? 'math') as SubjectId;
  const langParam = params.get('lang');
  const language: LangFilter = langParam === 'ky' || langParam === 'ru' ? langParam : 'all';
  const subjectAvailable = SUBJECTS.find((s) => s.id === subject)!.available;

  const setFilter = (key: 'subject' | 'lang', value: string) => {
    const next = new URLSearchParams(params);
    if ((key === 'lang' && value === 'all') || (key === 'subject' && value === 'math'))
      next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const matchesLang = (langs: TeachingLang[]) => language === 'all' || langs.includes(language);
  const visibleGroups = groups.filter((g) => g.subject === subject && matchesLang([g.language]));
  const visibleTutors = tutors.filter(
    (tu) => tu.subjects.includes(subject) && matchesLang(tu.languages),
  );

  const priceNote = (pkg: Package) => {
    switch (pkg.id) {
      case 'group':
        return fmt(P.rangeGroup, {
          min: formatPrice(prices.group.min),
          max: formatPrice(prices.group.max),
        });
      case 'pass':
        return fmt(P.rangePass, {
          min: formatPrice(prices.platformPass.min),
          max: formatPrice(prices.platformPass.max),
        });
      case 'one-on-one':
        return fmt(P.rangeOneOnOne, {
          min: formatPrice(prices.oneOnOne.min),
          max: formatPrice(prices.oneOnOne.max),
        });
      default:
        return undefined;
    }
  };

  const ctas: Record<PackageId, { label: string; to: string }> = {
    free: { label: P.ctaFree, to: '/diagnostic' },
    pass: { label: P.ctaPass, to: '/checkout/pass' },
    group: { label: P.ctaGroup, to: '#groups' },
    'group-regions': { label: P.ctaRegions, to: '/checkout/group-regions?group=math-regions' },
    'one-on-one': { label: P.ctaOneOnOne, to: '#tutors' },
  };

  const yes = <Icon name="check" className="text-brand-600 mx-auto size-5" />;
  const no = <span className="text-slate-300">—</span>;
  const compare: { label: string; cells: ReactNode[] }[] = [
    { label: P.compareRows.diagnostic, cells: [yes, yes, yes, yes, yes] },
    {
      label: P.compareRows.mocks,
      cells: [P.mocksFree, P.mocksPass, P.mocksGroup, P.mocksGroup, P.mocksPass],
    },
    { label: P.compareRows.practice, cells: [no, yes, yes, yes, yes] },
    {
      label: P.compareRows.lessons,
      cells: [no, no, P.lessonsGroup, P.lessonsGroup, P.lessonsOneOnOne],
    },
    { label: P.compareRows.homework, cells: [no, no, yes, yes, yes] },
    { label: P.compareRows.parent, cells: [no, yes, yes, yes, yes] },
  ];

  const scrollTo = (hash: string) =>
    document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <section className="from-brand-50 bg-gradient-to-b to-slate-50">
        <Container className="py-10 sm:py-14">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {P.title}
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">{P.subtitle}</p>
        </Container>
      </section>

      {/* Formats */}
      <section aria-labelledby="formats" className="py-10">
        <Container>
          <SectionHeading id="formats" title={P.formatsTitle} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => {
              const cta = ctas[pkg.id];
              const note = priceNote(pkg);
              return (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  badge={pkg.popular ? t.common.popular : undefined}
                  action={
                    <div className="space-y-3">
                      {(note || pkg.installments) && (
                        <div className="space-y-1 text-xs text-slate-500">
                          {note && <p>{note}</p>}
                          {pkg.installments && (
                            <p className="font-semibold text-emerald-700">✓ {P.installments}</p>
                          )}
                        </div>
                      )}
                      {cta.to.startsWith('#') ? (
                        <Button
                          fullWidth
                          variant={pkg.popular ? 'primary' : 'secondary'}
                          onClick={() => scrollTo(cta.to)}
                        >
                          {cta.label}
                        </Button>
                      ) : (
                        <Button
                          fullWidth
                          to={cta.to}
                          variant={pkg.popular ? 'primary' : 'secondary'}
                        >
                          {cta.label}
                        </Button>
                      )}
                    </div>
                  }
                />
              );
            })}
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
            <Icon name="info" className="mt-0.5 size-4 shrink-0 text-slate-500" />
            {P.paymentNote}
          </p>
        </Container>
      </section>

      {/* Filters */}
      <div className="sticky top-16 z-20 border-y border-slate-200 bg-white/95 backdrop-blur">
        <Container className="flex flex-col gap-2.5 py-3">
          <div
            role="group"
            aria-label={P.subject}
            className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            <span className="mr-1 shrink-0 text-xs font-bold tracking-wide text-slate-500 uppercase">
              {P.subject}
            </span>
            {SUBJECTS.map((s) => (
              <FilterPill
                key={s.id}
                active={subject === s.id}
                onClick={() => setFilter('subject', s.id)}
              >
                {t.subjects[s.id]}
                {!s.available && (
                  <Badge tone={subject === s.id ? 'brand' : 'neutral'} className="text-[10px]">
                    {t.common.comingSoon}
                  </Badge>
                )}
              </FilterPill>
            ))}
          </div>
          <div role="group" aria-label={P.language} className="flex flex-wrap items-center gap-2">
            <span className="mr-1 shrink-0 text-xs font-bold tracking-wide text-slate-500 uppercase">
              {P.language}
            </span>
            {(['all', 'ky', 'ru'] as const).map((v) => (
              <FilterPill key={v} active={language === v} onClick={() => setFilter('lang', v)}>
                {v === 'all' ? P.allLanguages : t.teachingLang[v]}
              </FilterPill>
            ))}
          </div>
        </Container>
      </div>

      {/* Groups */}
      <section id="groups" aria-labelledby="groups-title" className="scroll-mt-40 py-10">
        <Container>
          {subjectAvailable ? (
            <>
              <SectionHeading id="groups-title" title={P.groupsTitle} text={P.groupsText} />
              {visibleGroups.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleGroups.map((g) => (
                    <GroupCard
                      key={g.id}
                      group={g}
                      action={
                        <div className="space-y-3">
                          <p>
                            <span className="text-2xl font-extrabold text-slate-900">
                              {formatPrice(groupPrice(g))}
                            </span>{' '}
                            <span className="text-sm text-slate-500">{t.units.month}</span>
                          </p>
                          <Button
                            to={groupCheckoutPath(g)}
                            fullWidth
                            aria-label={`${P.join}: ${labels.name(g)}`}
                          >
                            {P.join}
                          </Button>
                        </div>
                      }
                    />
                  ))}
                </div>
              ) : (
                <Card className="text-center text-slate-600">{P.noGroups}</Card>
              )}
            </>
          ) : (
            <Card className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="groups-title" className="text-xl font-bold text-slate-900">
                  {fmt(P.comingTitle, { subject: t.subjects[subject] })}
                </h2>
                <p className="mt-1 text-slate-600">{P.comingText}</p>
              </div>
              <Button to="/#waitlist" variant="secondary">
                {P.comingCta}
              </Button>
            </Card>
          )}
        </Container>
      </section>

      {/* Tutors */}
      <section
        id="tutors"
        aria-labelledby="tutors-title"
        className="scroll-mt-40 bg-white py-10 sm:py-14"
      >
        <Container>
          <SectionHeading id="tutors-title" title={P.tutorsTitle} text={P.tutorsText} />
          {visibleTutors.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTutors.map((tu) => (
                <TutorCard key={tu.id} tutor={tu} />
              ))}
            </div>
          ) : (
            <Card className="text-center text-slate-600">{P.noTutors}</Card>
          )}
        </Container>
      </section>

      {/* Comparison */}
      <section aria-labelledby="compare" className="py-10 sm:py-14">
        <Container>
          <SectionHeading id="compare" title={P.compareTitle} />
          <div
            className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"
            tabIndex={0}
            role="region"
            aria-labelledby="compare"
          >
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left">
                  <th scope="col" className="p-3 font-semibold text-slate-600">
                    {P.compareFeature}
                  </th>
                  {packages.map((pkg) => (
                    <th
                      key={pkg.id}
                      scope="col"
                      className={cn(
                        'p-3 text-center font-bold text-slate-900',
                        pkg.popular && 'bg-brand-50',
                      )}
                    >
                      {l(pkg.name)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compare.map((row) => (
                  <tr key={row.label} className="border-b border-slate-100 last:border-0">
                    <th scope="row" className="p-3 text-left font-medium text-slate-700">
                      {row.label}
                    </th>
                    {row.cells.map((cell, i) => (
                      <td
                        key={i}
                        className={cn(
                          'p-3 text-center text-slate-700',
                          packages[i].popular && 'bg-brand-50/60',
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>
    </>
  );
}
