const getResidentBlock = (resident) => String(resident?.block || '').trim();
export const getResidentLot = (resident) => String(resident?.lotNumber ?? resident?.lot_number ?? '').trim();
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
  const selectedBlock = String(block || '').trim();
  if (!selectedBlock) return [];
  return getRegisteredResidents(residents).filter(
    (resident) => getResidentBlock(resident) === selectedBlock
  );
};
