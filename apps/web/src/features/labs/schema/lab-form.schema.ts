import { z } from 'zod';

import {
  COUNTRY_CODES,
  FILM_PROCESSES,
  LAB_OPERATING_STATUSES,
  LAB_SERVICE_ANSWERS,
  LAB_SOCIAL_LINKS_MAX,
  STILL_FILM_FORMATS,
  labFieldsSchema,
  type Lab,
} from '@roll-bound/contracts';

const isHttps = (value: string) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

// The messages are keys of the `labs` messages: a field shows them translated (useFieldMessage).
const text = (max: 200 | 254 | 500 | 50 | 1000) =>
  z.string().trim().max(max, `labs.max${max}`);

const httpsText = text(500).refine(
  (value) => !value || isHttps(value),
  'labs.httpsAddress'
);

/** The social links field holds one link per line. */
const socialLinkLines = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export const labFormSchema = z.strictObject({
  name: text(200).min(1, 'labs.nameRequired'),
  description: z.string().max(2000, 'labs.max2000'),
  address: text(500),
  city: text(200),
  country: z.enum(COUNTRY_CODES).or(z.literal('')),
  website: httpsText,
  email: text(254).refine(
    (value) => !value || z.email().safeParse(value).success,
    'labs.emailInvalid'
  ),
  phone: text(50),
  socialLinks: z.string().superRefine((value, context) => {
    const links = socialLinkLines(value);
    if (links.length > LAB_SOCIAL_LINKS_MAX) {
      context.addIssue({
        code: 'custom',
        message: 'labs.socialLinksMax',
      });
    } else if (links.some((link) => link.length > 500 || !isHttps(link))) {
      context.addIssue({
        code: 'custom',
        message: 'labs.socialLinkInvalid',
      });
    }
  }),
  operatingStatus: z.enum(LAB_OPERATING_STATUSES),
  filmFormats: z.array(z.enum(STILL_FILM_FORMATS)),
  developmentProcesses: z.array(z.enum(FILM_PROCESSES)),
  pushPull: z.enum(LAB_SERVICE_ANSWERS),
  scanning: z.enum(LAB_SERVICE_ANSWERS),
  additionalServices: text(500),
  serviceNotes: text(1000),
  scannerIds: z.array(z.string()),
  defaultScannerId: z.string(),
  scannerChoice: z.string(),
});

export type LabFormValues = z.input<typeof labFormSchema>;

export const EMPTY_LAB_FORM: LabFormValues = {
  name: '',
  description: '',
  address: '',
  city: '',
  country: '',
  website: '',
  email: '',
  phone: '',
  socialLinks: '',
  operatingStatus: 'unknown',
  filmFormats: [],
  developmentProcesses: [],
  pushPull: 'unknown',
  scanning: 'unknown',
  additionalServices: '',
  serviceNotes: '',
  scannerIds: [],
  defaultScannerId: '',
  scannerChoice: '',
};

export function toLabFormValues(lab: Lab): LabFormValues {
  return {
    name: lab.name,
    description: lab.description ?? '',
    address: lab.address ?? '',
    city: lab.city ?? '',
    country: lab.country ?? '',
    website: lab.website ?? '',
    email: lab.email ?? '',
    phone: lab.phone ?? '',
    socialLinks: lab.socialLinks.join('\n'),
    operatingStatus: lab.operatingStatus,
    filmFormats: [...(lab.filmFormats ?? [])],
    developmentProcesses: [...(lab.developmentProcesses ?? [])],
    pushPull: lab.pushPull,
    scanning: lab.scanning,
    additionalServices: lab.additionalServices ?? '',
    serviceNotes: lab.serviceNotes ?? '',
    scannerIds: lab.scannerIds,
    defaultScannerId: lab.defaultScannerId ?? '',
    scannerChoice: '',
  };
}

/** The writable lab fields that the form values describe. Blank becomes not recorded. */
export const toLabFields = (values: LabFormValues) =>
  labFieldsSchema.parse({
    ...Object.fromEntries(
      Object.entries(values).filter(([key]) => key !== 'scannerChoice')
    ),
    defaultScannerId: values.defaultScannerId || null,
    country: values.country || null,
    socialLinks: socialLinkLines(values.socialLinks),
  });

/** The api's field errors, on the form fields that show them. */
export function labFieldErrors(fields: Record<string, string> | undefined) {
  return Object.keys(fields ?? {}).flatMap((field) => {
    const formField = field.split('.')[0]!;
    return formField in EMPTY_LAB_FORM
      ? [
          {
            field: formField as keyof LabFormValues,
            // The api's reason is English: the field shows this translated message instead.
            reason: 'saveMessages.fieldRefused',
          },
        ]
      : [];
  });
}
