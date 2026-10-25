// CALAMBA SENTRINA SUBDIVISION MASTER BLOCK & LOT REGISTRY (Client-Side)
export const SENTRINA_BLOCKS = {
  1: { maxLots: 19, isAmenities: false },
  2: { maxLots: 33, isAmenities: false },
  3: { maxLots: 26, isAmenities: false },
  4: { maxLots: 28, isAmenities: false },
  5: { maxLots: 0, isAmenities: true }, // Block 5 Amenities
  6: { maxLots: 12, isAmenities: false },
  7: { maxLots: 14, isAmenities: false },
  8: { maxLots: 14, isAmenities: false },
  9: { maxLots: 14, isAmenities: false },
  10: { maxLots: 20, isAmenities: false },
  11: { maxLots: 20, isAmenities: false },
  12: { maxLots: 16, isAmenities: false },
  13: { maxLots: 16, isAmenities: false },
  14: { maxLots: 59, isAmenities: false },
  15: { maxLots: 11, isAmenities: false },
  16: { maxLots: 5, isAmenities: false },
};

export const getMasterBlocks = () => {
  return Object.keys(SENTRINA_BLOCKS)
    .map(Number)
    .filter(b => !SENTRINA_BLOCKS[b].isAmenities)
    .sort((a, b) => a - b);
};

export const getLotsForBlock = (block) => {
  const b = parseInt(String(block || '').trim(), 10);
  if (!b || !SENTRINA_BLOCKS[b] || SENTRINA_BLOCKS[b].isAmenities) return [];
  const max = SENTRINA_BLOCKS[b].maxLots;
  const lots = [];
  for (let i = 1; i <= max; i++) {
    lots.push(String(i));
  }
  return lots;
};

