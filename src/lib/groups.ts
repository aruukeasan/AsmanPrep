import { tutorsById, type Group } from '../data';
import { fmt, useI18n } from '../i18n/context';

/** Human labels for a group: "Математика — 2-деңгээл", "Шш/Бш 18:00". */
export function useGroupLabels() {
  const { t } = useI18n();
  return {
    name: (g: Group) => `${t.subjects[g.subject]} — ${fmt(t.group.level, { n: g.level })}`,
    schedule: (g: Group) => `${g.days.map((d) => t.date.daysShort[d]).join('/')} ${g.time}`,
    seats: (g: Group) => fmt(t.group.seatsLeft, { left: g.seatsLeft, total: g.capacity }),
    tutor: (g: Group) => tutorsById[g.tutorId],
  };
}

/** Checkout URL for joining a specific group. */
export function groupCheckoutPath(g: Group) {
  return `/checkout/${g.regions ? 'group-regions' : 'group'}?group=${g.id}`;
}
