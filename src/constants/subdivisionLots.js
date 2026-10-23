// ============================================================================
// CALAMBA SENTRINA SUBDIVISION MASTER BLOCK & LOT REGISTRY
// ============================================================================
// Block 1: 19 lots   Block 2: 33 lots   Block 3: 26 lots   Block 4: 28 lots
// Block 5: Amenities (non-residential, 0 lots)
// Block 6: 12 lots   Block 7: 14 lots   Block 8: 14 lots   Block 9: 14 lots
// Block 10: 20 lots  Block 11: 20 lots  Block 12: 16 lots  Block 13: 16 lots
// Block 14: 59 lots  Block 15: 11 lots  Block 16: 5 lots
// Total Residential Lots: 307
// ============================================================================

export const SENTRINA_BLOCKS = [
  { block: '1', maxLots: 19, label: 'Block 1 (19 Lots)', isAmenity: false, isAmenities: false },
  { block: '2', maxLots: 33, label: 'Block 2 (33 Lots)', isAmenity: false, isAmenities: false },
  { block: '3', maxLots: 26, label: 'Block 3 (26 Lots)', isAmenity: false, isAmenities: false },
  { block: '4', maxLots: 28, label: 'Block 4 (28 Lots)', isAmenity: false, isAmenities: false },
  { block: '5', maxLots: 0, label: 'Block 5 (Amenities Area)', isAmenity: true, isAmenities: true },
  { block: '6', maxLots: 12, label: 'Block 6 (12 Lots)', isAmenity: false, isAmenities: false },
  { block: '7', maxLots: 14, label: 'Block 7 (14 Lots)', isAmenity: false, isAmenities: false },
  { block: '8', maxLots: 14, label: 'Block 8 (14 Lots)', isAmenity: false, isAmenities: false },
  { block: '9', maxLots: 14, label: 'Block 9 (14 Lots)', isAmenity: false, isAmenities: false },
  { block: '10', maxLots: 20, label: 'Block 10 (20 Lots)', isAmenity: false, isAmenities: false },
  { block: '11', maxLots: 20, label: 'Block 11 (20 Lots)', isAmenity: false, isAmenities: false },
  { block: '12', maxLots: 16, label: 'Block 12 (16 Lots)', isAmenity: false, isAmenities: false },
  { block: '13', maxLots: 16, label: 'Block 13 (16 Lots)', isAmenity: false, isAmenities: false },
  { block: '14', maxLots: 59, label: 'Block 14 (59 Lots)', isAmenity: false, isAmenities: false },
  { block: '15', maxLots: 11, label: 'Block 15 (11 Lots)', isAmenity: false, isAmenities: false },
  { block: '16', maxLots: 5, label: 'Block 16 (5 Lots)', isAmenity: false, isAmenities: false },
];

export const RESIDENTIAL_BLOCKS = SENTRINA_BLOCKS.filter((b) => !b.isAmenity);

export const RESIDENTIAL_BLOCK_OPTIONS = RESIDENTIAL_BLOCKS.map((b) => ({
  value: b.block,
  label: b.label,
  maxLots: b.maxLots,
}));

export const TOTAL_RESIDENTIAL_LOTS = 307;
export const TOTAL_SENTRINA_RESIDENTIAL_LOTS = 307;

export const getLotsForBlock = (block) => {
  const bStr = String(block || '').trim();
  const info = SENTRINA_BLOCKS.find((item) => item.block === bStr);
  if (!info || info.isAmenity || info.maxLots <= 0) return [];
  return Array.from({ length: info.maxLots }, (_, idx) => String(idx + 1));
};

export const validateSentrinaBlockLot = (block, lotNumber) => {
  const b = parseInt(String(block || '').trim(), 10);
  const l = parseInt(String(lotNumber || '').trim(), 10);
  const blockInfo = SENTRINA_BLOCKS.find((item) => parseInt(item.block, 10) === b);

  if (isNaN(b) || !blockInfo) {
    const msg = 'Invalid Block. Sentrina only has Blocks 1 to 16.';
    return { valid: false, error: msg, message: msg };
  }
  if (blockInfo.isAmenity) {
    const msg = 'Block 5 is reserved for Subdivision Amenities and cannot be assigned to a resident.';
    return { valid: false, error: msg, message: msg };
  }
  if (isNaN(l) || l < 1 || l > blockInfo.maxLots) {
    const msg = `Invalid Lot for Block ${b}. Valid lots are 1 to ${blockInfo.maxLots}.`;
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
};
