import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Privacy Policy`,
    msg`EuroBonus Finder has no accounts, no advertising and no analytics. Your browsing stays on your device.`,
  ),
);
