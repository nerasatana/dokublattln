// Error answers of the API: a stable code plus parameters; the client turns them into text in its
// language. The codes are the keys under "serverErrors" in en.json, so a typo is a type error.
import type en from './i18n/en.json';

type Codes<T> = { [K in keyof T & string]: T[K] extends string ? K : `${K}.${Codes<T[K]>}` }[keyof T & string];

export type ErrorCode = Codes<(typeof en)['serverErrors']>;

/** Names of form fields, translated by the client (keys under "fieldNames"). */
export type FieldName = keyof (typeof en)['fieldNames'];

export type ErrorParams = { field?: FieldName } & Record<string, string | number>;

export interface ServerError {
  code: ErrorCode;
  params?: ErrorParams;
}

/** Body of every error answer. */
export interface ErrorResponse {
  error: ServerError;
}

/** Note on an uploaded PDF whose text cannot be searched. */
export type PdfNote = '' | 'encrypted' | 'noText';
