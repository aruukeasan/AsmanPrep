import type { Region, RegionId } from './types';

export const regions: Region[] = [
  {
    id: 'bishkek',
    name: { ky: 'Бишкек шаары', ru: 'г. Бишкек' },
    city: { ky: 'Бишкек', ru: 'Бишкек' },
  },
  { id: 'osh-city', name: { ky: 'Ош шаары', ru: 'г. Ош' }, city: { ky: 'Ош', ru: 'Ош' } },
  {
    id: 'chui',
    name: { ky: 'Чүй облусу', ru: 'Чуйская область' },
    city: { ky: 'Токмок', ru: 'Токмок' },
  },
  {
    id: 'osh',
    name: { ky: 'Ош облусу', ru: 'Ошская область' },
    city: { ky: 'Өзгөн', ru: 'Узген' },
  },
  {
    id: 'jalal-abad',
    name: { ky: 'Жалал-Абад облусу', ru: 'Джалал-Абадская область' },
    city: { ky: 'Жалал-Абад', ru: 'Джалал-Абад' },
  },
  {
    id: 'issyk-kul',
    name: { ky: 'Ысык-Көл облусу', ru: 'Иссык-Кульская область' },
    city: { ky: 'Каракол', ru: 'Каракол' },
  },
  {
    id: 'naryn',
    name: { ky: 'Нарын облусу', ru: 'Нарынская область' },
    city: { ky: 'Нарын', ru: 'Нарын' },
  },
  {
    id: 'talas',
    name: { ky: 'Талас облусу', ru: 'Таласская область' },
    city: { ky: 'Талас', ru: 'Талас' },
  },
  {
    id: 'batken',
    name: { ky: 'Баткен облусу', ru: 'Баткенская область' },
    city: { ky: 'Баткен', ru: 'Баткен' },
  },
];

export const regionsById = Object.fromEntries(regions.map((r) => [r.id, r])) as Record<
  RegionId,
  Region
>;
