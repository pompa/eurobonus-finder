import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../src/head';

export const head = defineHead((c) => ({
  ...pageHead(
    c,
    msg`EuroBonus Finder: EuroBonus partners in Safari`,
    msg`A Safari extension for iPhone, iPad and Mac that shows when a shop is a SAS EuroBonus partner.`,
  ),
  titleTemplate: '',
}));
