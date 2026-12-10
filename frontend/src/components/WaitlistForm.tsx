import { useState, type FormEvent } from 'react';
import { fmt, useI18n } from '../i18n/context';
import { saveJSON } from '../lib/storage';
import { isValidContact } from '../lib/validation';
import Button from './ui/Button';
import Card from './ui/Card';
import Icon from './Icon';
import Input from './ui/Input';
import Select from './ui/Select';

type Errors = Partial<Record<'name' | 'contact' | 'role', string>>;

export default function WaitlistForm() {
  const { t } = useI18n();
  const w = t.landing;
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [role, setRole] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = t.validation.required;
    if (!isValidContact(contact)) next.contact = t.validation.contact;
    if (!role) next.role = t.validation.choose;
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    // Demo only: remember the entry locally, nothing is sent anywhere.
    saveJSON('waitlist', { name: name.trim(), contact: contact.trim(), role });
    setDone(true);
  };

  if (done) {
    return (
      <Card className="text-center" role="status">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Icon name="check" className="size-6" />
        </span>
        <h3 className="mt-4 text-xl font-bold text-slate-900">
          {fmt(w.waitlistSuccessTitle, { name: name.trim() })}
        </h3>
        <p className="mt-2 text-slate-600">
          {fmt(w.waitlistSuccessText, { contact: contact.trim() })}
        </p>
        <Button
          variant="ghost"
          className="mt-4"
          onClick={() => {
            setDone(false);
            setName('');
            setContact('');
            setRole('');
          }}
        >
          {w.waitlistAgain}
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <Input
          label={w.waitlistName}
          name="name"
          autoComplete="given-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <Input
          label={w.waitlistContact}
          name="contact"
          inputMode="tel"
          autoComplete="tel"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          hint={w.waitlistContactHint}
          error={errors.contact}
        />
        <Select
          label={w.waitlistRole}
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder={t.validation.choose}
          error={errors.role}
          options={Object.entries(w.waitlistRoles).map(([value, label]) => ({ value, label }))}
        />
        <Button type="submit" fullWidth size="lg">
          {w.waitlistSubmit}
        </Button>
      </form>
    </Card>
  );
}
