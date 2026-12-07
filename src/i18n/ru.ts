import type { Dict } from './types';

/** Russian UI strings. Must match the shape of ky.ts (TypeScript enforces this). */
const ru: Dict = {
  meta: {
    langName: 'Русский',
    langShort: 'RU',
  },
  common: {
    freeTest: 'Бесплатный тест',
    close: 'Закрыть',
    menu: 'Меню',
    language: 'Язык',
    home: 'Главная',
    back: 'Назад',
    next: 'Далее',
    comingSoon: 'Скоро',
    som: 'сом',
    perMonth: 'в месяц',
    perHour: 'в час',
    demoBadge: 'Прототип — демо-данные',
    placeholder: 'Эта страница появится на следующем шаге.',
  },
  nav: {
    main: 'Основное меню',
    packages: 'Тарифы',
    dashboard: 'Кабинет',
    parents: 'Родителям',
    tutors: 'Тьюторам',
    skip: 'Перейти к содержимому',
  },
  footer: {
    note: 'Это прототип: настоящей регистрации, занятий и оплаты нет.',
    rights: 'Все права защищены.',
    devLink: 'Дизайн-система',
  },
  pages: {
    signup: 'Регистрация',
    diagnostic: 'Диагностический тест',
    results: 'Результаты',
    packages: 'Тарифы и тьюторы',
    tutor: 'Профиль тьютора',
    checkout: 'Оплата',
    dashboard: 'Кабинет ученика',
    parent: 'Отчёт для родителей',
    tutorPanel: 'Панель тьютора',
    notFound: 'Страница не найдена',
  },
};

export default ru;
