import Container from '../components/layout/Container';
import Icon, { type IconName } from '../components/Icon';
import PackageCard from '../components/PackageCard';
import SectionHeading from '../components/SectionHeading';
import TutorCard from '../components/TutorCard';
import TutorAvatar from '../components/TutorAvatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ProgressBar from '../components/ui/ProgressBar';
import WaitlistForm from '../components/WaitlistForm';
import { exam } from '../config';
import { useContent } from '../content/context';
import { groupsById, nationalMockTests, topics, tutorsById, type Package } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { useDateFormat } from '../lib/date';

const stepIcons: IconName[] = ['target', 'users', 'chart'];

/** A static preview of what the diagnostic result looks like (sells the funnel). */
function ResultPreview() {
  const { t } = useI18n();
  const l = useLocalize();
  const group = groupsById['math-l2'];
  const tutor = tutorsById[group.tutorId];
  return (
    <Card className="shadow-brand-900/5 relative mx-auto w-full max-w-sm shadow-xl">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">{t.landing.previewTitle}</p>
        <Badge tone="success">+24</Badge>
      </div>
      <p className="mt-3 text-xs text-slate-500">{t.landing.previewScore}</p>
      <p className="text-4xl font-extrabold tracking-tight text-slate-900">
        128–142{' '}
        <span className="text-base font-semibold text-slate-500">/ {exam.mainMaxScore}</span>
      </p>
      <ProgressBar
        value={135}
        max={exam.mainMaxScore}
        size="sm"
        className="mt-3"
        ariaLabel={t.landing.previewScore}
      />
      <p className="mt-5 text-xs text-slate-500">{t.landing.previewWeak}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(['math-geometry', 'math-percent', 'grammar-cases'] as const).map((id) => (
          <Badge key={id} tone="warning">
            {l(topics[id].name)}
          </Badge>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
        <TutorAvatar tutor={tutor} size="sm" />
        <div className="min-w-0 text-sm">
          <p className="text-xs text-slate-500">{t.landing.previewGroup}</p>
          <p className="truncate font-semibold text-slate-900">
            {t.subjects.math} · {fmt(t.group.level, { n: group.level })}
          </p>
          <p className="text-xs text-slate-600">
            {group.days.map((d) => t.date.daysShort[d]).join('/')} {group.time} ·{' '}
            {fmt(t.group.seatsLeft, { left: group.seatsLeft, total: group.capacity })}
          </p>
        </div>
      </div>
    </Card>
  );
}

export default function LandingPage() {
  const { t } = useI18n();
  const date = useDateFormat();
  const L = t.landing;
  const { tutors, packagesById } = useContent();
  const featuredTutors = tutors.filter((tu) => tu.subjects.includes('math'));
  const previewPackages = [
    packagesById.pass,
    packagesById.group,
    packagesById['one-on-one'],
  ].filter((p): p is Package => p !== undefined);

  return (
    <>
      {/* Hero */}
      <section className="from-brand-50 overflow-hidden bg-gradient-to-b to-slate-50">
        <Container className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <Badge tone="brand">{L.heroBadge}</Badge>
            <h1 className="mt-4 text-[2rem] leading-tight font-extrabold tracking-tight text-balance text-slate-900 sm:text-5xl">
              {L.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">{L.heroText}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button to="/diagnostic" size="lg">
                {L.heroCta}
                <Icon name="arrowRight" />
              </Button>
              <Button to="/packages" size="lg" variant="secondary">
                {L.heroSecondary}
              </Button>
            </div>
            <ul className="mt-6 flex flex-col gap-2 text-sm text-slate-700 sm:flex-row sm:flex-wrap sm:gap-x-5">
              {L.heroPoints.map((p) => (
                <li key={p} className="flex items-center gap-1.5">
                  <Icon name="check" className="text-brand-600 size-4" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <ResultPreview />
        </Container>
      </section>

      {/* Problem */}
      <section aria-labelledby="problem" className="py-14 sm:py-20">
        <Container>
          <SectionHeading id="problem" title={L.problemTitle} text={L.problemText} />
          <div className="grid gap-4 sm:grid-cols-3">
            {L.stats.map((s) => (
              <Card key={s.value}>
                <p className="text-brand-700 text-3xl font-extrabold">{s.value}</p>
                <p className="mt-2 text-sm text-slate-600">{s.label}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="bg-white py-14 sm:py-20">
        <Container>
          <SectionHeading id="how" title={L.howTitle} />
          <ol className="grid gap-4 sm:grid-cols-3">
            {L.steps.map((step, i) => (
              <li
                key={step.title}
                className="relative rounded-2xl border border-slate-200 p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="bg-brand-700 flex size-10 items-center justify-center rounded-xl text-white">
                    <Icon name={stepIcons[i]} />
                  </span>
                  <span className="text-sm font-bold text-slate-500">0{i + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8">
            <Button to="/diagnostic">{L.heroCta}</Button>
          </div>
        </Container>
      </section>

      {/* Tutors */}
      <section aria-labelledby="tutors" className="py-14 sm:py-20">
        <Container>
          <SectionHeading
            id="tutors"
            title={L.tutorsTitle}
            text={L.tutorsText}
            action={
              <Button to="/packages#tutors" variant="ghost">
                {L.tutorsAll}
                <Icon name="arrowRight" className="size-4" />
              </Button>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
          </div>
        </Container>
      </section>

      {/* Packages preview */}
      <section aria-labelledby="pricing" className="bg-white py-14 sm:py-20">
        <Container>
          <SectionHeading
            id="pricing"
            title={L.packagesTitle}
            text={L.packagesText}
            action={
              <Button to="/packages" variant="ghost">
                {L.packagesAll}
                <Icon name="arrowRight" className="size-4" />
              </Button>
            }
          />
          <div className="grid gap-4 lg:grid-cols-3">
            {previewPackages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                compact
                badge={pkg.popular ? t.common.popular : undefined}
                action={
                  <Button to="/packages" fullWidth variant={pkg.popular ? 'primary' : 'secondary'}>
                    {t.common.more}
                  </Button>
                }
              />
            ))}
          </div>
        </Container>
      </section>

      {/* National mock test banner */}
      <section aria-labelledby="mock" className="py-14 sm:py-20">
        <Container>
          <div className="bg-brand-800 overflow-hidden rounded-3xl p-6 text-white sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
              <div>
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                  {L.mockBadge}
                </span>
                <h2 id="mock" className="mt-3 text-2xl font-extrabold sm:text-3xl">
                  {L.mockTitle}
                </h2>
                <p className="text-brand-100 mt-2 max-w-lg">{L.mockText}</p>
                <Button
                  to="/signup"
                  variant="secondary"
                  className="text-brand-800 mt-6 border-transparent"
                >
                  {L.mockCta}
                </Button>
              </div>
              <ul className="grid grid-cols-3 gap-3">
                {nationalMockTests.map((m) => (
                  <li key={m.id} className="rounded-2xl bg-white/10 p-4 text-center">
                    <Icon name="calendar" className="text-brand-200 mx-auto size-5" />
                    <p className="mt-2 text-sm font-bold sm:text-base">{date.short(m.date)}</p>
                    <p className="text-brand-200 text-xs">2027</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="bg-white py-14 sm:py-20">
        <Container className="max-w-3xl">
          <SectionHeading id="faq" title={L.faqTitle} />
          <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
            {L.faq.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span
                    aria-hidden
                    className="text-xl leading-none text-slate-500 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* Waitlist */}
      <section aria-labelledby="waitlist" className="py-14 sm:py-20">
        <Container className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <SectionHeading
            id="waitlist"
            title={L.waitlistTitle}
            text={L.waitlistText}
            className="mb-0"
          />
          <WaitlistForm />
        </Container>
      </section>
    </>
  );
}
