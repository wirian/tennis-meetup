import { RequestValidationError, type FieldError } from '../validation/request-validation.js';
import { skillValues, type PlayerProfileInput, type SkillValue } from './types.js';

const allowedProfileFields = new Set(['displayName', 'skill', 'utr']);
const allowedSkillFields = new Set(['scale', 'value']);

export function readPlayerProfileInput(body: unknown): PlayerProfileInput {
  if (!isRecord(body)) {
    throw new RequestValidationError([
      { code: 'INVALID_TYPE', field: 'body', message: 'Provide the player profile fields.' },
    ]);
  }

  const fieldErrors: FieldError[] = [];
  const displayName = readDisplayName(body.displayName, fieldErrors);
  const skill = readSkill(body.skill, fieldErrors);
  const utr = readUtr(body.utr, fieldErrors);

  for (const field of Object.keys(body)) {
    if (!allowedProfileFields.has(field)) {
      fieldErrors.push({
        code: 'UNRECOGNIZED_FIELD',
        field,
        message: 'Remove this field and submit only the core profile fields.',
      });
    }
  }

  if (fieldErrors.length > 0 || displayName === null || skill === null) {
    throw new RequestValidationError(fieldErrors);
  }

  return { displayName, skill, utr };
}

function readDisplayName(value: unknown, fieldErrors: FieldError[]): string | null {
  if (typeof value !== 'string') {
    fieldErrors.push({
      code: 'REQUIRED',
      field: 'displayName',
      message: 'Enter a name or alias other players can recognize.',
    });
    return null;
  }

  const trimmed = value.trim();
  const characterCount = Array.from(trimmed).length;

  if (characterCount < 1 || characterCount > 80) {
    fieldErrors.push({
      code: 'INVALID_LENGTH',
      field: 'displayName',
      message: 'Enter a display name between 1 and 80 characters.',
    });
    return null;
  }

  if (/[\u0000-\u001f\u007f-\u009f]/u.test(trimmed)) {
    fieldErrors.push({
      code: 'INVALID_FORMAT',
      field: 'displayName',
      message: 'Enter a display name without line breaks or control characters.',
    });
    return null;
  }

  return trimmed;
}

function readSkill(value: unknown, fieldErrors: FieldError[]): PlayerProfileInput['skill'] | null {
  if (!isRecord(value)) {
    fieldErrors.push({
      code: 'REQUIRED',
      field: 'skill',
      message: 'Choose the level that best describes your current tennis.',
    });
    return null;
  }

  let valid = true;

  if (value.scale !== 'SELF_REPORTED_V1') {
    valid = false;
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'skill.scale',
      message: 'Use the approved self-reported skill scale.',
    });
  }

  if (!isSkillValue(value.value)) {
    valid = false;
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'skill.value',
      message: 'Choose Beginner, Developing, Intermediate, or Advanced.',
    });
  }

  for (const field of Object.keys(value)) {
    if (!allowedSkillFields.has(field)) {
      valid = false;
      fieldErrors.push({
        code: 'UNRECOGNIZED_FIELD',
        field: `skill.${field}`,
        message: 'Remove this field and submit only the approved skill fields.',
      });
    }
  }

  if (!valid) {
    return null;
  }

  return { scale: 'SELF_REPORTED_V1', value: value.value as SkillValue };
}

function readUtr(value: unknown, fieldErrors: FieldError[]): number | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fieldErrors.push({
      code: 'INVALID_TYPE',
      field: 'utr',
      message: 'Enter UTR as a number, or leave it blank.',
    });
    return null;
  }

  if (value < 1 || value > 16.5) {
    fieldErrors.push({
      code: 'OUT_OF_RANGE',
      field: 'utr',
      message: 'Enter a UTR from 1.00 to 16.50, or leave it blank.',
    });
    return null;
  }

  if (Math.abs(value * 100 - Math.round(value * 100)) > Number.EPSILON * 100) {
    fieldErrors.push({
      code: 'INVALID_PRECISION',
      field: 'utr',
      message: 'Enter UTR using no more than two decimal places.',
    });
    return null;
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSkillValue(value: unknown): value is SkillValue {
  return typeof value === 'string' && skillValues.includes(value as SkillValue);
}
