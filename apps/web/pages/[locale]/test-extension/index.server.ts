import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Test the extension`,
    msg`Check whether Safari lets EuroBonus Finder run on every website.`,
  ),
);
