import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Support`,
    msg`Help with EuroBonus Finder: check the extension, report a bug, or email us.`,
  ),
);
