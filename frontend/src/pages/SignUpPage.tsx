import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Checkbox from '../components/ui/Checkbox';
import ChoiceGroup from '../components/ui/ChoiceGroup';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { regions, type RegionId, type TeachingLang } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { isValidContact } from '../lib/validation';
import { useApp } from '../state/context';

type Field = 'name' | 'grade' | 'region' | 'testLanguage' | 'parentContact' | 'consent';

export default function SignUpPage() {
  const { t, lang } = useI18n();
  const l = useLocalize();
  const S = t.signup;
  const navigate = useNavigate();
  const { state, update } = useApp();
  const existing = state.profile;

  const [editing, setEditing] = useState(!existing);
  const [name, setName] = useState(existing?.name ?? '');
  const [grade, setGrade] = useState<'10' | '11' | ''>(
    existing ? (String(existing.grade) as '10' | '11') : '',
  );
  const [region, setRegion] = useState<RegionId | ''>(existing?.region ?? '');
  const [testLanguage, setTestLanguage] = useState<TeachingLang | ''>(
    existing?.testLanguage ?? lang,
  );
  const [parentContact, setParentContact] = useState(existing?.parentContact ?? '');
  const [isAdult, setIsAdult] = useState(existing?.isAdult ?? false);
  const [consent, setConsent] = useState(existing?.parentConsent ?? false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<Field, string>> = {};
    if (name.trim().length < 2) next.name = t.validation.required;
    if (!grade) next.grade = t.validation.choose;
    if (!region) next.region = t.validation.choose;
    if (!testLanguage) next.testLanguage = t.validation.choose;
    if (!isValidContact(parentContact)) next.parentContact = t.validation.contact;
    if (!isAdult && !consent) next.consent = S.consentError;
    setErrors(next);
    if (Object.keys(next).length > 0) {
      // Move focus to the first invalid field for keyboard and screen-reader users.
      requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>('[aria-invalid="true"], fieldset[aria-describedby] input')
          ?.focus();
      });
      return;
    }
    update({
      profile: {
        name: name.trim(),
        grade: Number(grade) as 10 | 11,
        region: region as RegionId,
        testLanguage: testLanguage as TeachingLang,
        parentContact: parentContact.trim(),
        isAdult,
        parentConsent: isAdult ? false : consent,
        createdAt: new Date().toISOString(),
      },
    });
    navigate('/diagnostic');
  };

  return (
    <Container className="grid gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="max-w-xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{S.title}</h1>
        <p className="mt-2 text-slate-600">{S.subtitle}</p>

        {existing && !editing ? (
          <Card className="mt-6">
            <p className="font-semibold text-slate-900">
              {fmt(S.already, { name: existing.name })}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button to="/diagnostic">{S.continueTest}</Button>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                {S.edit}
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="mt-6">
            <form noValidate onSubmit={onSubmit} className="space-y-5">
              <Input
                label={S.name}
                name="name"
                autoComplete="name"
                placeholder={S.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
              />
              <ChoiceGroup
                legend={S.grade}
                name="grade"
                value={grade}
                onChange={setGrade}
                error={errors.grade}
                options={(['10', '11'] as const).map((g) => ({
                  value: g,
                  label: fmt(S.gradeOption, { n: g }),
                }))}
              />
              <Select
                label={S.region}
                name="region"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionId)}
                placeholder={t.validation.choose}
                error={errors.region}
                options={regions.map((r) => ({ value: r.id, label: l(r.name) }))}
              />
              <ChoiceGroup
                legend={S.testLanguage}
                name="testLanguage"
                value={testLanguage}
                onChange={setTestLanguage}
                error={errors.testLanguage}
                options={(['ky', 'ru'] as const).map((v) => ({
                  value: v,
                  label: t.teachingLang[v],
                }))}
              />
              <Input
                label={S.parentContact}
                name="parentContact"
                inputMode="tel"
                value={parentContact}
                onChange={(e) => setParentContact(e.target.value)}
                hint={S.parentContactHint}
                error={errors.parentContact}
              />
              <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                <Checkbox
                  label={S.adult}
                  checked={isAdult}
                  onChange={(e) => setIsAdult(e.target.checked)}
                />
                {!isAdult && (
                  <Checkbox
                    label={S.consent}
                    checked={consent}
                    required
                    onChange={(e) => setConsent(e.target.checked)}
                    error={errors.consent}
                  />
                )}
              </div>
              <Button type="submit" size="lg" fullWidth>
                {S.submit}
                <Icon name="arrowRight" />
              </Button>
              <p className="flex items-start gap-2 text-xs text-slate-500">
                <Icon name="lock" className="mt-px size-4 shrink-0" />
                {S.privacy}
              </p>
            </form>
          </Card>
        )}
      </div>

      <aside className="bg-brand-800 rounded-2xl p-6 text-white">
        <p className="font-bold">{S.benefitsTitle}</p>
        <ul className="mt-4 space-y-3 text-sm">
          {S.benefits.map((b) => (
            <li key={b} className="flex gap-2">
              <Icon name="check" className="text-brand-200 mt-0.5 size-4 shrink-0" />
              {b}
            </li>
          ))}
        </ul>
      </aside>
    </Container>
  );
}
