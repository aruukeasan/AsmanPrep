import type ky from './ky';

/** Same keys as ky.ts, every leaf a string. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { [K in keyof T]: Widen<T[K]> };

export type Dict = Widen<typeof ky>;

/** Content that exists in both languages (used by mock data). */
export type Localized = { ky: string; ru: string };
