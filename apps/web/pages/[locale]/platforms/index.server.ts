import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Where it runs`,
    msg`EuroBonus Finder works in Safari on iPhone, iPad and Mac. See which versions we support.`,
  ),
);
