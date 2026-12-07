import { prices } from '../config';
import type { Package, PackageId } from './types';

/** Prices always come from src/config.ts. */
export const packages: Package[] = [
  {
    id: 'free',
    price: prices.free,
    unit: 'free',
    includesLessons: false,
    name: { ky: 'Акысыз', ru: 'Бесплатно' },
    description: {
      ky: 'Деңгээлиңизди билип, баштап көрүңүз',
      ru: 'Узнайте свой уровень и попробуйте',
    },
    features: [
      { ky: 'Диагностикалык тест жана болжолдуу балл', ru: 'Диагностический тест и прогноз балла' },
      { ky: 'Айына 1 сынамык тест', ru: '1 пробный тест в месяц' },
      { ky: 'Алсыз темалардын тизмеси', ru: 'Список слабых тем' },
    ],
  },
  {
    id: 'pass',
    price: prices.platformPass.standard,
    priceMax: prices.platformPass.max,
    unit: 'season',
    includesLessons: false,
    installments: true,
    name: { ky: 'Платформа абонементи', ru: 'Абонемент платформы' },
    description: {
      ky: 'Өз алдынча даярдануу үчүн: февраль–май сезону',
      ru: 'Для самостоятельной подготовки: сезон февраль–май',
    },
    features: [
      { ky: 'Бөлүмдөр жана темалар боюнча практика', ru: 'Практика по разделам и темам' },
      { ky: 'Айына 2 сынамык тест + түшүндүрмөлөр', ru: '2 пробных теста в месяц + разборы' },
      { ky: 'Прогресс жана балл динамикасы', ru: 'Прогресс и динамика баллов' },
      { ky: 'Ата-энеге апталык отчёт', ru: 'Еженедельный отчёт родителям' },
    ],
  },
  {
    id: 'group',
    price: prices.group.standard,
    priceMax: prices.group.max,
    unit: 'month',
    includesLessons: true,
    popular: true,
    installments: true,
    name: { ky: 'Топтук сабактар', ru: 'Групповые занятия' },
    description: {
      ky: '6–8 окуучу, деңгээл боюнча, 220+ балл алган тьютор менен',
      ru: '6–8 учеников по уровню, с тьютором, набравшим 220+',
    },
    features: [
      { ky: 'Жумасына 2 жандуу сабак', ru: '2 живых занятия в неделю' },
      { ky: 'Үй тапшырмасы жана текшерүү', ru: 'Домашние задания с проверкой' },
      { ky: 'Айына 1 сынамык тест', ru: 'Ежемесячный пробный тест' },
      { ky: 'Платформа абонементи кошо', ru: 'Абонемент платформы включён' },
      { ky: 'Ата-энеге апталык отчёт', ru: 'Еженедельный отчёт родителям' },
    ],
  },
  {
    id: 'group-regions',
    price: prices.groupRegions,
    unit: 'month',
    includesLessons: true,
    installments: true,
    name: { ky: 'Топ «Региондор»', ru: 'Группа «Регионы»' },
    description: {
      ky: 'Бишкектен тышкаркы окуучулар үчүн арзаныраак онлайн топ',
      ru: 'Доступная онлайн-группа для учеников из регионов',
    },
    features: [
      { ky: 'Дем алыш күндөрү 2 сабак', ru: '2 занятия по выходным' },
      { ky: 'Сабактын жазуусу — начар интернет үчүн', ru: 'Запись урока — для слабого интернета' },
      { ky: 'Үй тапшырмасы жана айлык тест', ru: 'Домашние задания и ежемесячный тест' },
      { ky: 'Ата-энеге апталык отчёт', ru: 'Еженедельный отчёт родителям' },
    ],
  },
  {
    id: 'one-on-one',
    price: prices.oneOnOne.standard,
    priceMax: prices.oneOnOne.max,
    unit: 'pack',
    includesLessons: true,
    name: { ky: 'Жеке сабактар 1:1', ru: 'Индивидуально 1:1' },
    description: {
      ky: `${prices.oneOnOne.packSize} сааттык пакет, ыңгайлуу убакытта`,
      ru: `Пакет из ${prices.oneOnOne.packSize} часов в удобное время`,
    },
    features: [
      { ky: 'Жеке план алсыз темалар боюнча', ru: 'Личный план по слабым темам' },
      { ky: 'Тьюторду өзүңүз тандайсыз', ru: 'Вы сами выбираете тьютора' },
      { ky: 'Платформа абонементи кошо', ru: 'Абонемент платформы включён' },
    ],
  },
];

export const packagesById = Object.fromEntries(packages.map((p) => [p.id, p])) as Record<
  PackageId,
  Package
>;

/** Total to pay for a package (1:1 = hourly price × pack size). */
export function packageTotal(pkg: Package): number {
  return pkg.unit === 'pack' ? pkg.price * prices.oneOnOne.packSize : pkg.price;
}
