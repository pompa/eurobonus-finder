import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activationState } from './activation.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = 1_800_000_000_000;
const loggedIn = { now, loginExpiresAt: now + HOUR, hasAffiliateCookie: false, checksCookie: true };

test('no login', () => {
  assert.equal(activationState({ ...loggedIn, loginExpiresAt: undefined }), 'loginRequired');
});

test('expired login', () => {
  assert.equal(activationState({ ...loggedIn, loginExpiresAt: now }), 'loginRequired');
});

test('logged in, never activated', () => {
  assert.equal(activationState(loggedIn), 'ready');
});

test('a cookie without an activation is not ours', () => {
  assert.equal(activationState({ ...loggedIn, hasAffiliateCookie: true }), 'ready');
});

test('activated with its cookie, whatever the login', () => {
  const input = {
    ...loggedIn,
    activatedAt: now - DAY,
    hasAffiliateCookie: true,
    loginExpiresAt: undefined,
  };
  assert.equal(activationState(input), 'activated');
});

test('activated but the cookie is missing', () => {
  assert.equal(activationState({ ...loggedIn, activatedAt: now - HOUR }), 'cookiesNeeded');
});

test('an activation ends after 7 days', () => {
  const input = { ...loggedIn, hasAffiliateCookie: true };
  assert.equal(activationState({ ...input, activatedAt: now - 7 * DAY + 1 }), 'activated');
  assert.equal(activationState({ ...input, activatedAt: now - 7 * DAY }), 'ready');
});

test('a Partner with no cookie to check is trusted for one day', () => {
  const input = { ...loggedIn, checksCookie: false };
  assert.equal(activationState({ ...input, activatedAt: now - DAY + 1 }), 'activated');
  assert.equal(activationState({ ...input, activatedAt: now - DAY }), 'ready');
});
