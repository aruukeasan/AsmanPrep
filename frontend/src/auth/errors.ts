import { useI18n } from '../i18n/context';
import type { ApiErrors } from '../lib/api';

/** Turn server error codes ({"phone": "phone_taken"}) into messages in the current language. */
export function useErrorText() {
  const { t } = useI18n();
  const messages: Record<string, string> = t.auth.errors;
  return (errors: ApiErrors): Record<string, string> =>
    Object.fromEntries(
      Object.entries(errors).map(([field, code]) => [field, messages[code] ?? messages.unknown]),
    );
}
