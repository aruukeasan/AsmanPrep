import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../auth/context';
import { useErrorText } from '../auth/errors';
import Container from '../components/layout/Container';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import PasswordInput from '../components/ui/PasswordInput';
import { brand } from '../config';
import { fmt, useI18n } from '../i18n/context';

export default function LoginPage() {
  const { t } = useI18n();
  const A = t.auth;
  const { user, login } = useAuth();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await login(phone, password);
    setBusy(false);
    if (result.ok && result.data.user) navigate(homeFor(result.data.user));
    else if (!result.ok) setErrors(errorText(result.errors));
  };

  return (
    <Container className="max-w-md py-10 sm:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{A.loginTitle}</h1>
      <p className="mt-2 text-slate-600">{A.loginSubtitle}</p>
      <Card className="mt-6">
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          <Input
            label={A.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0700 123 456"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
          />
          <PasswordInput
            label={A.password}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
            {A.loginSubmit}
          </Button>
        </form>
        <p className="mt-4 text-sm text-slate-500">{fmt(A.forgot, { contact: brand.telegram })}</p>
      </Card>
      <div className="mt-6 space-y-2 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">{A.noAccount}</p>
        <p>
          <Link to="/signup" className="text-brand-700 font-semibold hover:underline">
            {A.signupStudent}
          </Link>
          {' · '}
          <Link to="/signup/parent" className="text-brand-700 font-semibold hover:underline">
            {A.signupParent}
          </Link>
        </p>
      </div>
    </Container>
  );
}
