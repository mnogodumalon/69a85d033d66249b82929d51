// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Anmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kurs?: string; // applookup -> URL zu 'Kurse' Record
    teilnehmer_vorname?: string;
    teilnehmer_nachname?: string;
    teilnehmer_email?: string;
    teilnehmer_telefon?: string;
    anmeldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    besondere_anforderungen?: string;
    notfallkontakt_name?: string;
    notfallkontakt_telefon?: string;
  };
}

export interface Kursleiter {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    yoga_stile?: LookupValue[];
    qualifikationen?: string;
    beschreibung?: string;
  };
}

export interface Kurse {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kursname?: string;
    beschreibung?: string;
    yoga_stil?: LookupValue;
    kursleiter?: string; // applookup -> URL zu 'Kursleiter' Record
    startdatum?: string; // Format: YYYY-MM-DD oder ISO String
    enddatum?: string; // Format: YYYY-MM-DD oder ISO String
    wochentag?: LookupValue;
    uhrzeit?: string;
    dauer?: number;
    raum?: string;
    max_teilnehmer?: number;
    preis?: number;
  };
}

export const APP_IDS = {
  ANMELDUNGEN: '69a85ce22ba6d67d73ecd8a2',
  KURSLEITER: '69a85cd8198610c119f31312',
  KURSE: '69a85ce1f9f7bb6ba8573d62',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  kursleiter: {
    yoga_stile: [{ key: "hatha", label: "Hatha Yoga" }, { key: "vinyasa", label: "Vinyasa Yoga" }, { key: "ashtanga", label: "Ashtanga Yoga" }, { key: "yin", label: "Yin Yoga" }, { key: "kundalini", label: "Kundalini Yoga" }, { key: "bikram", label: "Bikram Yoga" }, { key: "power", label: "Power Yoga" }, { key: "restorative", label: "Restorative Yoga" }, { key: "prenatal", label: "Prenatal Yoga" }, { key: "meditation", label: "Meditation" }],
  },
  kurse: {
    yoga_stil: [{ key: "hatha", label: "Hatha Yoga" }, { key: "vinyasa", label: "Vinyasa Yoga" }, { key: "ashtanga", label: "Ashtanga Yoga" }, { key: "yin", label: "Yin Yoga" }, { key: "kundalini", label: "Kundalini Yoga" }, { key: "bikram", label: "Bikram Yoga" }, { key: "power", label: "Power Yoga" }, { key: "restorative", label: "Restorative Yoga" }, { key: "prenatal", label: "Prenatal Yoga" }, { key: "meditation", label: "Meditation" }],
    wochentag: [{ key: "montag", label: "Montag" }, { key: "dienstag", label: "Dienstag" }, { key: "mittwoch", label: "Mittwoch" }, { key: "donnerstag", label: "Donnerstag" }, { key: "freitag", label: "Freitag" }, { key: "samstag", label: "Samstag" }, { key: "sonntag", label: "Sonntag" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'anmeldungen': {
    'kurs': 'applookup/select',
    'teilnehmer_vorname': 'string/text',
    'teilnehmer_nachname': 'string/text',
    'teilnehmer_email': 'string/email',
    'teilnehmer_telefon': 'string/tel',
    'anmeldedatum': 'date/date',
    'besondere_anforderungen': 'string/textarea',
    'notfallkontakt_name': 'string/text',
    'notfallkontakt_telefon': 'string/tel',
  },
  'kursleiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'yoga_stile': 'multiplelookup/checkbox',
    'qualifikationen': 'string/textarea',
    'beschreibung': 'string/textarea',
  },
  'kurse': {
    'kursname': 'string/text',
    'beschreibung': 'string/textarea',
    'yoga_stil': 'lookup/select',
    'kursleiter': 'applookup/select',
    'startdatum': 'date/date',
    'enddatum': 'date/date',
    'wochentag': 'lookup/select',
    'uhrzeit': 'string/text',
    'dauer': 'number',
    'raum': 'string/text',
    'max_teilnehmer': 'number',
    'preis': 'number',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;
export type CreateKursleiter = StripLookup<Kursleiter['fields']>;
export type CreateKurse = StripLookup<Kurse['fields']>;