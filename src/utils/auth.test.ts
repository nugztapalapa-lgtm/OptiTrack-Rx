import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccountSignIn,
  countPendingAccounts,
  normalizeUsername,
  validateRegistrationForm,
} from './auth';

test('normalizeUsername trims whitespace and lowercases consistently', () => {
  assert.equal(normalizeUsername('  Optician.Jane  '), 'optician.jane');
  assert.equal(normalizeUsername('STAFF_01'), 'staff_01');
});

test('validateRegistrationForm rejects missing, malformed, short, and mismatched fields', () => {
  const errors = validateRegistrationForm({
    fullName: '',
    username: 'a!',
    email: 'not-an-email',
    password: '123',
    confirmPassword: '456',
  });

  assert.ok(errors.fullName);
  assert.ok(errors.username);
  assert.ok(errors.email);
  assert.ok(errors.password);
  assert.ok(errors.confirmPassword);

  const leadingHyphen = validateRegistrationForm({
    fullName: 'Rina Kusuma',
    username: '-rina',
    email: '',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.ok(leadingHyphen.username);
});

test('validateRegistrationForm accepts valid registration with optional email', () => {
  const validWithEmail = validateRegistrationForm({
    fullName: 'Rina Kusuma',
    username: 'rina.optician',
    email: 'rina@clinic.id',
    password: 'strong-password-123',
    confirmPassword: 'strong-password-123',
  });
  assert.deepEqual(validWithEmail, {});

  const validWithoutEmail = validateRegistrationForm({
    fullName: 'Dewi Pratama',
    username: 'dewi_staff-02',
    email: '',
    password: 'pin-987654',
    confirmPassword: 'pin-987654',
  });
  assert.deepEqual(validWithoutEmail, {});
});

test('canAccountSignIn allows only Active accounts and explains blocked states', () => {
  assert.deepEqual(canAccountSignIn('Active'), { allowed: true });

  const pending = canAccountSignIn('Pending');
  assert.equal(pending.allowed, false);
  assert.match(pending.reason || '', /pending administrator approval/i);

  const rejected = canAccountSignIn('Rejected');
  assert.equal(rejected.allowed, false);
  assert.match(rejected.reason || '', /not approved/i);

  const disabled = canAccountSignIn('Disabled');
  assert.equal(disabled.allowed, false);
  assert.match(disabled.reason || '', /disabled/i);
});

test('countPendingAccounts tallies only Pending accounts', () => {
  const total = countPendingAccounts([
    { status: 'Pending' },
    { status: 'Active' },
    { status: 'Pending' },
    { status: 'Rejected' },
    { status: 'Disabled' },
  ]);
  assert.equal(total, 2);
});
