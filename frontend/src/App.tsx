import { MapView } from './components/MapView';
import type { PharmacyResult } from './api/types';

const fake: PharmacyResult[] = [
  {
    stockItemId: 1,
    pharmacy: { id: 1, name: 'Test Pharmacy', address: 'Somewhere', phone: null, latitude: 29.9668, longitude: 30.9248 },
    drug: { id: 1, name: 'Panadol', strength: '500 mg', form: 'tablet', activeIngredient: 'Paracetamol' },
    available: 5,
    price: 54,
    distanceKm: null,
    updatedAt: new Date().toISOString(),
  },
];

function App() {
  return (
    <div style={{ padding: 20 }}>
      <h1>PharmaLink</h1>
      <MapView items={fake} />
    </div>
  );
}

export default App;