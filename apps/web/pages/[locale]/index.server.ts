import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../src/head';

export const head = defineHead((c) => ({
  ...pageHead(
    c,
    msg`EuroBonus Finder: EuroBonus partners in Safari`,
    msg`Never miss your bonus points again when you shop. A free Safari extension for iPhone, iPad and Mac that shows which shops give SAS EuroBonus points.`,
  ),
  titleTemplate: '',
}));
