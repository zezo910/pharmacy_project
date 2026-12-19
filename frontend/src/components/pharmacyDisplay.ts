import type { PharmacyResult } from '../api/types';

// Display-only formatting. Keep the original demo identifiers in the database,
// so rerunning the additive seed can still find the same branches.
export function pharmacyDisplay(pharmacy: PharmacyResult['pharmacy']) {
  const branch = /^PharmaLink DEMO - (.+) ([AB])$/.exec(pharmacy.name);
  if (!branch) return { name: pharmacy.name, address: pharmacy.address };
  const [, city, letter] = branch;
  const area = pharmacy.address.replace(/^DEMO ONLY - not a real pharmacy, /, '');
  return {
    name: `${city} ${letter === 'A' ? 'Central' : 'City'} Pharmacy`,
    address: `${area} (approximate area)`,
  };
}
