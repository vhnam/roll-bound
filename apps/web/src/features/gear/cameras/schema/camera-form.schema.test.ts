import { describe, expect, it } from 'vitest';

import { createCameraSchema } from '@roll-bound/contracts';

import {
  cameraFormSchema,
  type CameraFormValues,
  EMPTY_CAMERA_FORM,
  fieldErrorsOf,
  toCreateCameraBody,
} from './camera-form.schema';

const ID = '00000000-0000-4000-8000-000000000000';
const MOUNT = '00000000-0000-4000-8000-000000000001';

const errorPaths = (values: object) =>
  cameraFormSchema
    .safeParse({ ...EMPTY_CAMERA_FORM, ...values })
    .error?.issues.map((issue) => issue.path.join('.'));

const fixed: Partial<CameraFormValues> = {
  brand: 'Canon',
  model: 'Canonet QL17',
  format: '35mm',
  lensType: 'fixed',
  builtInLensName: 'Canon Lens 40mm f/1.7',
  focalLength: '40',
  maxAperture: '1.7',
  apertures: [1.7, 2, 2.8],
  lensSerialNumber: ' 987654 ',
};

describe('cameraFormSchema', () => {
  it('starts at 35mm, and needs brand, model, format and lens type', () => {
    expect(EMPTY_CAMERA_FORM.format).toBe('35mm');
    expect(errorPaths({ format: '' })).toEqual([
      'brand',
      'model',
      'format',
      'lensType',
    ]);
  });

  it('checks only the selected lens type', () => {
    // The built-in lens fields of an interchangeable camera are kept, not checked.
    expect(
      errorPaths({
        ...fixed,
        lensType: 'interchangeable',
        focalLength: 'wide',
      })
    ).toEqual(['mountId']);
    expect(errorPaths({ ...fixed, focalLength: '', maxAperture: 'x' })).toEqual(
      ['focalLength', 'maxAperture']
    );
  });

  it('refuses a reversed shutter speed range', () => {
    expect(
      errorPaths({ ...fixed, slowestSpeed: '1/1000', fastestSpeed: '1/1' })
    ).toEqual(['fastestSpeed']);
  });
});

describe('toCreateCameraBody', () => {
  it('sends a fixed-lens camera the api accepts, without a mount', () => {
    const body = toCreateCameraBody(ID, {
      ...EMPTY_CAMERA_FORM,
      ...fixed,
      mountId: MOUNT,
    });
    expect(body).toMatchObject({
      mountId: null,
      builtInLens: { focalMinMm: 40, serialNumber: '987654' },
    });
    expect(createCameraSchema.safeParse(body).success).toBe(true);
  });

  it('sends an interchangeable camera without its built-in lens, Unknown mount as null', () => {
    const body = toCreateCameraBody(ID, {
      ...EMPTY_CAMERA_FORM,
      ...fixed,
      lensType: 'interchangeable',
      mountId: 'unknown',
      shutterSpeeds: ['1/1', '1/2'],
      hasBulb: true,
    });
    expect(body).toMatchObject({ mountId: null, builtInLens: null });
    expect(createCameraSchema.safeParse(body).success).toBe(true);
  });
});

describe('fieldErrorsOf', () => {
  it('maps built-in lens errors to the form fields', () => {
    expect(
      fieldErrorsOf({
        'builtInLens.apertures.2': 'Too wide',
        'builtInLens.serialNumber': 'Too long',
        ownerId: 'Unknown',
      })
    ).toEqual([
      { field: 'apertures', reason: 'Too wide' },
      { field: 'lensSerialNumber', reason: 'Too long' },
    ]);
  });
});
