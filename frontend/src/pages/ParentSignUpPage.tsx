import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/context';
import { useErrorText } from '../auth/errors';
import Container from '../components/layout/Container';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import PasswordInput from '../components/ui/PasswordInput';
import { useI18n } from '../i18n/context';

/** A parent signs up with their child's invite code (also works as a link: ?code=K7M2QX). */
export default function ParentSignUpPage() {
  const { t } = useI18n();
  const A = t.auth;
  const { user, registerParent } = useAuth();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(params.get('code') ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (user?.role === 'parent') return <Navigate to="/parent" replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await registerParent({ name, phone, password, inviteCode });
    setBusy(false);
    if (result.ok) navigate('/parent');
    else setErrors(errorText(result.errors));
  };

  return (
    <Container className="max-w-md py-10 sm:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{A.parentTitle}</h1>
      <p className="mt-2 text-slate-600">{A.parentSubtitle}</p>
      <Card className="mt-6">
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          <Input
            label={A.inviteCode}
            name="inviteCode"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={8}
            className="font-mono tracking-widest uppercase"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            hint={A.inviteCodeHint}
            error={errors.inviteCode}
          />
          <Input
            label={A.parentName}
            name="name"
            autoComplete="name"
            placeholder={A.parentNamePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Input
            label={A.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0700 123 456"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            hint={A.phoneHint}
            error={errors.phone}
          />
          <PasswordInput
            label={A.password}
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={A.passwordHint}
            error={errors.password}
            showLabel={A.showPassword}
            hideLabel={A.hidePassword}
          />
          {errors.form && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" fullWidth disabled={busy} aria-busy={busy}>
            {A.parentSubmit}
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-sm text-slate-600">
        {A.haveAccount}{' '}
        <Link to="/login" className="text-brand-700 font-semibold hover:underline">
          {A.login}
        </Link>
      </p>
    </Container>
  );
}
