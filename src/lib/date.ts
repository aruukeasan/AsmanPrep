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
