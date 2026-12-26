export const INCOME_NEGATIVE_ERROR = 'Income cannot be negative.';
export const INCOME_INVALID_ERROR = 'Please enter a valid annual family income.';
export const AGE_INVALID_ERROR = 'Please enter a valid age greater than 0.';
export const EMAIL_INVALID_ERROR = 'Please enter a valid email address.';
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_SHORT_ERROR = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
export const PASSWORD_MISMATCH_ERROR = 'Passwords do not match.';
export const FULL_NAME_ERROR = 'Please enter your full name.';
export const MARKS_PERCENT_ERROR = 'Percentage must be between 0 and 100.';
export const CGPA_ERROR = 'CGPA must be between 0 and 10.';

export function cgpaToPercent(cgpa: number): number {
  return Math.min(100, Number((cgpa * 9.5).toFixed(2)));
}

export interface ValidationResult<T = number> {
  valid: boolean;
  value?: T;
  error?: string;
}

/**
 * Validates annual family income.
 * - Accepts 0 and any positive finite number (including large values like 10000).
 * - Rejects negative numbers (e.g. -1000) with "Income cannot be negative."
 * - Rejects empty or non-numeric strings.
 */
export function validateIncome(raw: string | number | null | undefined): ValidationResult<number> {
  if (raw === null || raw === undefined) {
    return { valid: false, error: INCOME_INVALID_ERROR };
  }

  const str = String(raw).trim();
  if (str === '') {
    return { valid: false, error: INCOME_INVALID_ERROR };
  }

  // Disallow scientific notation tricks or stray characters while allowing integers and decimals with optional leading minus.
  if (!/^-?\d+(?:\.\d+)?$/.test(str)) {
    return { valid: false, error: INCOME_INVALID_ERROR };
  }

  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { valid: false, error: INCOME_INVALID_ERROR };
  }

  if (num < 0) {
    return { valid: false, error: INCOME_NEGATIVE_ERROR };
  }

  return { valid: true, value: num === 0 ? 0 : num };
}

/**
 * Validates applicant age.
 * - Accepts ONLY positive whole-number ages (e.g. 1, 19).
 * - Rejects 0, negative numbers (e.g. -5), decimals (e.g. 19.5), and non-numeric input
 *   with "Please enter a valid age greater than 0."
 */
export function validateAge(raw: string | number | null | undefined): ValidationResult<number> {
  if (raw === null || raw === undefined) {
    return { valid: false, error: AGE_INVALID_ERROR };
  }

  const str = String(raw).trim();
  if (str === '') {
    return { valid: false, error: AGE_INVALID_ERROR };
  }

  // Strict whole-number digits only (rejects negative signs, decimal points like 19.5, exponents, etc.)
  if (!/^\d+$/.test(str)) {
    return { valid: false, error: AGE_INVALID_ERROR };
  }

  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    return { valid: false, error: AGE_INVALID_ERROR };
  }

  return { valid: true, value: num };
}

export function validateEmail(raw: string | null | undefined): ValidationResult<string> {
  const email = String(raw ?? '').trim().toLowerCase();
  if (!email || email.length > 254) {
    return { valid: false, error: EMAIL_INVALID_ERROR };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: EMAIL_INVALID_ERROR };
  }
  return { valid: true, value: email };
}

export function validateFullName(raw: string | null | undefined): ValidationResult<string> {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 100) {
    return { valid: false, error: FULL_NAME_ERROR };
  }
  return { valid: true, value: name };
}

export function validatePassword(raw: string | null | undefined): ValidationResult<string> {
  const password = String(raw ?? '');
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { valid: false, error: PASSWORD_SHORT_ERROR };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  return { valid: true, value: password };
}

export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string,
): ValidationResult<string> {
  if (password !== confirmPassword) {
    return { valid: false, error: PASSWORD_MISMATCH_ERROR };
  }
  return { valid: true, value: confirmPassword };
}

/**
 * Validates qualifying exam percentage.
 * - Accepts finite numbers from 0 to 100 inclusive (decimals allowed).
 * - Rejects values < 0, > 100, or non-numeric input.
 */
export function validateMarksPercent(raw: string | number | null | undefined): ValidationResult<number> {
  const str = String(raw ?? '').trim();
  if (str === '' || !/^-?\d+(?:\.\d+)?$/.test(str)) {
    return { valid: false, error: MARKS_PERCENT_ERROR };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return { valid: false, error: MARKS_PERCENT_ERROR };
  }
  return { valid: true, value: num };
}

/**
 * Validates qualifying exam CGPA on a 10-point scale.
 * - Accepts finite numbers from 0 to 10 inclusive (decimals allowed).
 * - Rejects values < 0, > 10, or non-numeric input.
 */
export function validateCgpa(raw: string | number | null | undefined): ValidationResult<number> {
  const str = String(raw ?? '').trim();
  if (str === '' || !/^-?\d+(?:\.\d+)?$/.test(str)) {
    return { valid: false, error: CGPA_ERROR };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0 || num > 10) {
    return { valid: false, error: CGPA_ERROR };
  }
  return { valid: true, value: num };
}
