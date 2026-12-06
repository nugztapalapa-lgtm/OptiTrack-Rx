import type {
  AccountStatus,
  RegistrationFormErrors,
  RegistrationFormInput,
} from '../types/order';

const USERNAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateRegistrationForm(
  input: RegistrationFormInput,
): RegistrationFormErrors {
  const errors: RegistrationFormErrors = {};

  const fullName = input.fullName.trim();
  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Full name must be between 2 and 80 characters.';
  }

  const username = input.username.trim();
  if (!username) {
    errors.username = 'Username is required.';
  } else if (!USERNAME_PATTERN.test(username)) {
    errors.username =
      'Start with a letter or number (3–32 chars: letters, numbers, dots, underscores, hyphens).';
  }

  const email = input.email.trim();
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!input.password) {
    errors.password = 'Password or PIN is required.';
  } else if (input.password.length < 6) {
    errors.password = 'Password or PIN must be at least 6 characters.';
  } else if (input.password.length > 128) {
    errors.password = 'Password or PIN must be 128 characters or fewer.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password or PIN.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function canAccountSignIn(status: AccountStatus): {
  allowed: boolean;
  reason?: string;
} {
  switch (status) {
    case 'Active':
      return { allowed: true };
    case 'Pending':
      return {
        allowed: false,
        reason: 'Your account is pending administrator approval and activation.',
      };
    case 'Rejected':
      return {
        allowed: false,
        reason:
          'Your account registration was not approved. Please contact the administrator.',
      };
    case 'Disabled':
    default:
      return {
        allowed: false,
        reason:
          'Your account is currently disabled. Please contact the administrator.',
      };
  }
}

export function countPendingAccounts(
  accounts: ReadonlyArray<{ status: AccountStatus }>,
): number {
  return accounts.reduce(
    (count, account) => (account.status === 'Pending' ? count + 1 : count),
    0,
  );
}
