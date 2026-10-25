const getResidentBlock = (resident) => {
  const b = String(resident?.block || '').trim();
  const num = parseInt(b, 10);
  return isNaN(num) ? b : String(num);
};

export const getResidentLot = (resident) => {
  const l = String(resident?.lotNumber ?? resident?.lot_number ?? '').trim();
  const num = parseInt(l, 10);
  return isNaN(num) ? l : String(num);
};

const isActiveResident = (resident) => String(resident?.status || 'active').toLowerCase() === 'active';

export const getRegisteredResidents = (residents = []) => {
  const seenLots = new Set();
  return residents.filter((resident) => {
    const block = getResidentBlock(resident);
    const lot = getResidentLot(resident);
    if (!isActiveResident(resident) || !block || !lot) return false;

    const key = `${block}-${lot}`;
    if (seenLots.has(key)) return false;
    seenLots.add(key);
    return true;
  });
};

export const getRegisteredBlocks = (residents = []) => (
  [...new Set(getRegisteredResidents(residents).map(getResidentBlock))]
    .sort((a, b) => Number(a) - Number(b))
);

export const getRegisteredResidentsForBlock = (residents = [], block) => {
  const raw = String(block || '').trim();
  const parsed = parseInt(raw, 10);
  const selectedBlock = isNaN(parsed) ? raw : String(parsed);
  if (!selectedBlock) return [];
  return getRegisteredResidents(residents)
    .filter((resident) => getResidentBlock(resident) === selectedBlock)
    .sort((a, b) => Number(getResidentLot(a)) - Number(getResidentLot(b)));
};
