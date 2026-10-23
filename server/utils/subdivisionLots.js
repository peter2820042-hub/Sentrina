// ============================================================================
// CALAMBA SENTRINA SUBDIVISION MASTER BLOCK & LOT REGISTRY (Server)
// ============================================================================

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

export const TOTAL_RESIDENTIAL_LOTS = 307;
export const TOTAL_SENTRINA_RESIDENTIAL_LOTS = 307;

export function validateSentrinaBlockLot(block, lotNumber) {
  const b = parseInt(String(block || '').trim(), 10);
  const l = parseInt(String(lotNumber || '').trim(), 10);

  if (isNaN(b) || !SENTRINA_BLOCKS[b]) {
    const msg = 'Invalid Block. Calamba Sentrina only has Blocks 1 to 16.';
    return { valid: false, error: msg, message: msg };
  }
  const blockInfo = SENTRINA_BLOCKS[b];
  if (blockInfo.isAmenities) {
    const msg = 'Block 5 is reserved for Subdivision Amenities and cannot be registered as a residential lot.';
    return { valid: false, error: msg, message: msg };
  }
  if (isNaN(l) || l < 1 || l > blockInfo.maxLots) {
    const msg = `Invalid Lot for Block ${b}. Block ${b} only has Lots 1 to ${blockInfo.maxLots}.`;
    return { valid: false, error: msg, message: msg };
  }
  return {
    valid: true,
    block: String(b),
    lot: String(l),
    normalizedBlock: String(b),
    normalizedLot: String(l),
    maxLots: blockInfo.maxLots,
  };
}
