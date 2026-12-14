import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import type { PharmacyResult } from '../api/types';

export function MapView({ items }: { items: PharmacyResult[] }) {
  const center: [number, number] = items[0]
    ? [items[0].pharmacy.latitude, items[0].pharmacy.longitude]
    : [30.0444, 31.2357];

  return (
    <div className="map-wrap">
      <MapContainer center={center} zoom={12} style={{ height: 420, width: '100%' }}>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {items.map((item) => (
          <Marker
            key={item.stockItemId}
            position={[item.pharmacy.latitude, item.pharmacy.longitude]}
          >
            <Popup>
              <strong>{item.pharmacy.name}</strong>
              <br />{item.pharmacy.address}
              <br />{item.drug.name} {item.drug.strength} — {item.available} in stock
              <br />{item.price} EGP
              {item.distanceKm !== null && (
                <><br />{item.distanceKm.toFixed(1)} km away</>
              )}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}