import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Disclaimer`,
    msg`EuroBonus Finder is an independent project, not affiliated with SAS or EuroBonus.`,
  ),
);
