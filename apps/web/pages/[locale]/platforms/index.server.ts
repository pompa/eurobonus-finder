import { msg } from '@lingui/core/macro';
import { defineHead } from 'void';
import { pageHead } from '../../../src/head';

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`Where it runs`,
    msg`The devices and browsers EuroBonus Finder works on: Safari on iPhone, iPad and Mac.`,
  ),
);
