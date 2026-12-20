import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Downloads`,
    msg`Get EuroBonus Finder from the App Store, or test new versions with TestFlight.`,
  ),
);
