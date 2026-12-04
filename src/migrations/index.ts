import * as migration_20261204_071801_initial from './20261204_071801_initial';

export const migrations = [
  {
    up: migration_20261204_071801_initial.up,
    down: migration_20261204_071801_initial.down,
    name: '20261204_071801_initial'
  },
];
