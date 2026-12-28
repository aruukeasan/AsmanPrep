import { fmt, useI18n } from '../i18n/context';

/** Parse 'YYYY-MM-DD' as a local date (avoids timezone shifts). */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Returns formatters bound to the current language: "20-февраль" / "20 февраля". */
export function useDateFormat() {
  const { t } = useI18n();
  return {
    short: (iso: string) => {
      const d = parseDate(iso);
      return fmt(t.date.format, { d: d.getDate(), m: t.date.months[d.getMonth()] });
    },
    long: (iso: string) => {
      const d = parseDate(iso);
      return fmt(t.date.formatYear, {
        d: d.getDate(),
        m: t.date.months[d.getMonth()],
        y: d.getFullYear(),
      });
    },
  };
}

/** A server date-time ("2026-12-28T10:00:00+00:00") → the local calendar day "YYYY-MM-DD". */
export function localDay(dateTime: string): string {
  const d = new Date(dateTime);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
