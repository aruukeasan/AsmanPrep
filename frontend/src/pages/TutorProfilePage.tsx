import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import GroupCard from '../components/GroupCard';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import TutorAvatar from '../components/TutorAvatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ChoiceGroup from '../components/ui/ChoiceGroup';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { prices } from '../config';
import { useContent } from '../content/context';
import { groupPrice, tutorHourlyRate, type Tutor } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { useDateFormat } from '../lib/date';
import { formatPrice } from '../lib/format';
import { groupCheckoutPath } from '../lib/groups';
import { isValidContact } from '../lib/validation';
import { useApp } from '../state/context';

/** Three demo trial slots in the coming days. */
const TRIAL_SLOTS = [
  { id: 's1', date: '2026-12-09', time: '17:00' },
  { id: 's2', date: '2026-12-11', time: '18:30' },
  { id: 's3', date: '2026-12-12', time: '11:00' },
];

function TrialModal({
  tutor,
  open,
  onClose,
}: {
  tutor: Tutor;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const P = t.profile;
  const date = useDateFormat();
  const { state } = useApp();
  const [slot, setSlot] = useState('');
  const [name, setName] = useState(state.profile?.name ?? '');
  const [contact, setContact] = useState(state.profile?.parentContact ?? '');
  const [errors, setErrors] = useState<Partial<Record<'slot' | 'name' | 'contact', string>>>({});
  const [done, setDone] = useState(false);

  const slotLabel = (id: string) => {
    const s = TRIAL_SLOTS.find((x) => x.id === id);
    return s ? `${date.short(s.date)}, ${s.time}` : '';
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!slot) next.slot = t.validation.choose;
    if (!name.trim()) next.name = t.validation.required;
    if (!isValidContact(contact)) next.contact = t.validation.contact;
    setErrors(next);
    if (Object.keys(next).length === 0) setDone(true);
  };

  const close = () => {
    onClose();
    setDone(false);
  };

  return (
    <Modal open={open} onClose={close} title={P.trialTitle} closeLabel={t.common.close}>
      {done ? (
        <div role="status" className="py-2 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Icon name="check" className="size-6" />
          </span>
          <p className="mt-3 text-lg font-bold text-slate-900">{P.trialSuccessTitle}</p>
          <p className="mt-1 text-sm text-slate-600">
            {fmt(P.trialSuccessText, {
              tutor: tutor.name.split(' ')[0],
              slot: slotLabel(slot),
              contact,
            })}
          </p>
          <Button className="mt-5" onClick={close}>
            {t.common.close}
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-600">{P.trialNote}</p>
          <ChoiceGroup
            legend={P.trialSlot}
            name="slot"
            columns={3}
            value={slot}
            onChange={setSlot}
            error={errors.slot}
            options={TRIAL_SLOTS.map((s) => ({
              value: s.id,
              label: date.short(s.date),
              hint: s.time,
            }))}
          />
          <Input
            label={P.trialName}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Input
            label={P.trialContact}
            value={contact}
            inputMode="tel"
            onChange={(e) => setContact(e.target.value)}
            error={errors.contact}
          />
          <Button type="submit" fullWidth size="lg">
            {P.trialSubmit}
          </Button>
        </form>
      )}
    </Modal>
  );
}

export default function TutorProfilePage() {
  const { tutorId = '' } = useParams();
  const { t } = useI18n();
  const l = useLocalize();
  const P = t.profile;
  const [trialOpen, setTrialOpen] = useState(false);
  const [videoNote, setVideoNote] = useState(false);
  const { groups, tutorsById } = useContent();
  const tutor = tutorsById[tutorId];

  if (!tutor) {
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{P.notFound}</h1>
        <Button to="/packages#tutors" className="mt-6">
          {P.back}
        </Button>
      </Container>
    );
  }

  const tutorGroups = groups.filter((g) => g.tutorId === tutor.id);
  const hourly = tutorHourlyRate(tutor);
  const packTotal = hourly * prices.oneOnOne.packSize;
  const available = tutor.subjects.includes('math');

  const stats = [
    {
      label: P.ortScore,
      value: String(tutor.ortScore),
      sub: fmt(P.ortYear, { year: tutor.ortYear }),
    },
    { label: P.students, value: String(tutor.studentsTaught), sub: '' },
    { label: P.avgGain, value: `+${tutor.avgGain}`, sub: P.perSeason },
    {
      label: P.rating,
      value: tutor.rating.toFixed(1),
      sub: fmt(t.tutor.reviews, { n: tutor.reviews }),
    },
  ];

  return (
    <>
      <Container className="py-6 sm:py-10">
        <Link
          to="/packages#tutors"
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <Icon name="arrowLeft" className="size-4" />
          {P.back}
        </Link>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <div className="min-w-0 space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <TutorAvatar tutor={tutor} size="lg" />
              <div>
                <div className="flex flex-wrap gap-1.5">
                  {tutor.subjects.map((s) => (
                    <Badge key={s} tone="brand">
                      {t.subjects[s]}
                    </Badge>
                  ))}
                  <Badge>
                    <Icon name="map" className="size-3.5" />
                    {l(tutor.city)}
                  </Badge>
                </div>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                  {tutor.name}
                </h1>
                <p className="mt-1 text-lg text-slate-600">{l(tutor.headline)}</p>
              </div>
            </div>

            {/* Stats */}
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">{s.label}</dt>
                  <dd className="mt-1 text-2xl font-extrabold text-slate-900">{s.value}</dd>
                  {s.sub && <dd className="text-xs text-slate-500">{s.sub}</dd>}
                </div>
              ))}
            </dl>

            {/* Demo video placeholder */}
            <figure>
              <button
                type="button"
                onClick={() => setVideoNote(true)}
                className="group from-brand-800 relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br to-slate-900 text-white"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 400 225"
                  className="absolute inset-0 size-full opacity-20"
                  preserveAspectRatio="xMidYMax slice"
                >
                  <path d="M0 225 L110 90 L170 160 L230 70 L400 225 Z" fill="currentColor" />
                </svg>
                <span className="text-brand-800 relative flex size-16 items-center justify-center rounded-full bg-white/90 shadow-lg transition-transform group-hover:scale-105">
                  <svg aria-hidden viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                <span className="sr-only">{P.videoPlay}</span>
                <span className="absolute bottom-3 left-4 text-left text-sm font-semibold">
                  {P.videoTitle} · 2:00
                </span>
              </button>
              <figcaption
                className="mt-2 text-xs text-slate-500"
                role={videoNote ? 'status' : undefined}
              >
                {videoNote ? P.videoNote : P.videoCaption}
              </figcaption>
            </figure>

            {/* About */}
            <Card>
              <h2 className="text-lg font-bold text-slate-900">{P.about}</h2>
              <p className="mt-2 leading-relaxed text-slate-700">{l(tutor.bio)}</p>
              <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-slate-500">{P.education}</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">{l(tutor.university)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">{P.subjects}</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {tutor.subjects.map((s) => t.subjects[s]).join(', ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{P.languages}</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {tutor.languages.map((x) => t.teachingLang[x]).join(', ')}
                  </dd>
                </div>
              </dl>
            </Card>

            {/* Groups */}
            <section aria-labelledby="tutor-groups">
              <h2 id="tutor-groups" className="text-xl font-bold text-slate-900">
                {P.groupsTitle}
              </h2>
              {tutorGroups.length ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {tutorGroups.map((g) => (
                    <GroupCard
                      key={g.id}
                      group={g}
                      action={
                        <div className="flex items-center justify-between gap-3">
                          <p>
                            <span className="text-xl font-extrabold text-slate-900">
                              {formatPrice(groupPrice(g))}
                            </span>{' '}
                            <span className="text-xs text-slate-500">{t.units.month}</span>
                          </p>
                          <Button to={groupCheckoutPath(g)} size="sm">
                            {t.packages.join}
                          </Button>
                        </div>
                      }
                    />
                  ))}
                </div>
              ) : (
                <Card className="mt-4 text-slate-600">{P.noGroups}</Card>
              )}
            </section>
          </div>

          {/* Booking sidebar */}
          <aside className="lg:sticky lg:top-24">
            <Card highlight>
              <p className="text-sm font-semibold text-slate-500">{P.oneOnOne}</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                {fmt(P.hourly, { price: formatPrice(hourly) })}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {fmt(P.pack, { n: prices.oneOnOne.packSize, total: formatPrice(packTotal) })}
              </p>
              <Button
                fullWidth
                size="lg"
                className="mt-5 whitespace-normal"
                onClick={() => setTrialOpen(true)}
              >
                {P.trialCta}
              </Button>
              <p className="mt-2 text-center text-xs text-slate-500">{P.trialNote}</p>
              {available && (
                <Button
                  to={`/checkout/one-on-one?tutor=${tutor.id}`}
                  variant="secondary"
                  fullWidth
                  className="mt-3"
                >
                  {P.buyPack}
                </Button>
              )}
            </Card>
          </aside>
        </div>
      </Container>

      {/* Mobile sticky CTA */}
      <div className="sticky bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <Button
          fullWidth
          size="lg"
          onClick={() => setTrialOpen(true)}
          className="whitespace-normal"
        >
          {P.trialCta}
        </Button>
      </div>

      <TrialModal tutor={tutor} open={trialOpen} onClose={() => setTrialOpen(false)} />
    </>
  );
}
