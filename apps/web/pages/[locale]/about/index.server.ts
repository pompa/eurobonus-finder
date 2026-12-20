import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(c, msg`About`, msg`Why EuroBonus Finder exists, and who makes it.`),
);
