import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Verify extension`,
    msg`Check that Safari runs EuroBonus Finder on every website.`,
  ),
);
