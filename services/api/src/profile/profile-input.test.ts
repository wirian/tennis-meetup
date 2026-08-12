import { describe, expect, it } from 'vitest';

import { RequestValidationError } from '../validation/request-validation.js';
import { readPlayerProfileInput } from './profile-input.js';

describe('player profile input', () => {
  it.each(['BEGINNER', 'DEVELOPING', 'INTERMEDIATE', 'ADVANCED'] as const)(
    'accepts and normalizes the approved %s skill profile',
    (value) => {
      expect(
        readPlayerProfileInput({
          displayName: '  Alex 🎾  ',
          skill: { scale: 'SELF_REPORTED_V1', value },
        }),
      ).toEqual({
        displayName: 'Alex 🎾',
        skill: { scale: 'SELF_REPORTED_V1', value },
        utr: null,
      });
    },
  );

  it.each([null, 1, 1.01, 4.2, 16.5])('accepts optional or boundary UTR %s', (utr) => {
    expect(readPlayerProfileInput(validInput({ utr })).utr).toBe(utr);
  });

  it.each([
    ['4.2', 'INVALID_TYPE'],
    [0.99, 'OUT_OF_RANGE'],
    [16.51, 'OUT_OF_RANGE'],
    [4.201, 'INVALID_PRECISION'],
  ])('rejects invalid UTR %s', (utr, code) => {
    expectValidationError(validInput({ utr }), 'utr', code as string);
  });

  it.each([
    [{}, 'INVALID_VALUE'],
    [{ scale: 'SELF_REPORTED_V1', value: 'EXPERT' }, 'INVALID_VALUE'],
    [{ scale: 'OTHER', value: 'INTERMEDIATE' }, 'INVALID_VALUE'],
  ])('rejects invalid skill input', (skill, code) => {
    expectValidationError(validInput({ skill }), /^skill/, code as string);
  });

  it.each([
    ['   ', 'INVALID_LENGTH'],
    ['a'.repeat(81), 'INVALID_LENGTH'],
    ['Alex\nPrivate', 'INVALID_FORMAT'],
  ])('rejects invalid display name input', (displayName, code) => {
    expectValidationError(validInput({ displayName }), 'displayName', code);
  });

  it('rejects unrecognized core and nested fields', () => {
    try {
      readPlayerProfileInput({
        ...validInput(),
        contactNumber: '+64 21 555 0101',
        skill: {
          scale: 'SELF_REPORTED_V1',
          source: 'provider-payload',
          value: 'INTERMEDIATE',
        },
      });
      throw new Error('Expected validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(RequestValidationError);
      expect((error as RequestValidationError).fieldErrors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'contactNumber' }),
          expect.objectContaining({ field: 'skill.source' }),
        ]),
      );
      expect(JSON.stringify((error as RequestValidationError).fieldErrors)).not.toContain(
        '+64 21 555 0101',
      );
    }
  });
});

function validInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    displayName: 'Alex',
    skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
    ...overrides,
  };
}

function expectValidationError(input: unknown, field: string | RegExp, code: string): void {
  try {
    readPlayerProfileInput(input);
    throw new Error('Expected validation to fail');
  } catch (error) {
    expect(error).toBeInstanceOf(RequestValidationError);
    expect((error as RequestValidationError).fieldErrors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code,
          field: typeof field === 'string' ? field : expect.stringMatching(field),
        }),
      ]),
    );
  }
}
