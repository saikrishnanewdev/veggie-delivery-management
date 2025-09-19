// src/lib/deliveryZones.ts
// Example polygon data for delivery zones (GeoJSON format)
// You can expand this with real coordinates for your service areas

export const DELIVERY_ZONES = [
  {
    name: 'Colony A',
    city: 'Vijayawada',
    polygon: [
      [16.5062, 80.6480],
      [16.5070, 80.6500],
      [16.5080, 80.6490],
      [16.5075, 80.6470],
      [16.5062, 80.6480], // close the polygon
    ],
  },
  {
    name: 'Colony B',
    city: 'Vijayawada',
    polygon: [
      [16.5100, 80.6500],
      [16.5110, 80.6520],
      [16.5120, 80.6510],
      [16.5115, 80.6490],
      [16.5100, 80.6500],
    ],
  },
  // Add more zones as needed
];
