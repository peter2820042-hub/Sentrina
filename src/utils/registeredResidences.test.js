import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRegisteredBlocks,
  getRegisteredResidents,
  getRegisteredResidentsForBlock,
  getResidentLot,
} from './registeredResidences.js';

test('registered residence options include active, unique block and lot pairs', () => {
  const residents = [
    { block: 2, lot_number: 3, status: 'active' },
    { block: '2', lotNumber: '3', status: 'active' },
    { block: '10', lotNumber: '1', status: 'active' },
    { block: '1', lotNumber: '2', status: 'inactive' },
    { block: '3', status: 'active' },
  ];

  assert.deepEqual(getRegisteredBlocks(residents), ['2', '10']);
  assert.deepEqual(
    getRegisteredResidentsForBlock(residents, 2).map(getResidentLot),
    ['3']
  );
  assert.equal(getRegisteredResidents(residents).length, 2);
});

test('registered residence filtering trims string values and defaults missing status to active', () => {
  const residents = [{ block: ' 4 ', lotNumber: 6 }];

  assert.deepEqual(getRegisteredBlocks(residents), ['4']);
  assert.equal(getRegisteredResidentsForBlock(residents, '4').length, 1);
});
