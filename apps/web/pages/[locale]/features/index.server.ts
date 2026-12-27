import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Features`,
    msg`Everything EuroBonus Finder does in Safari: find partners on Google, activate points with a tap, and check that they are on before you pay.`,
  ),
);
