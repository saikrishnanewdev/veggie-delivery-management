// src/lib/pincodeToCity.ts
// Maps a pincode to the nearest big city (service city)
// Extend this mapping as needed for your service area

const PINCODE_TO_CITY: Record<string, string> = {
  // Example Andhra Pradesh pincodes
  '520001': 'Vijayawada',
  '522001': 'Guntur',
  '524001': 'Nellore',
  '530001': 'Visakhapatnam',
  '515001': 'Anantapur',
  '518001': 'Kurnool',
  '516001': 'Kadapa',
  '517501': 'Tirupati',
  
  // Additional pincodes for current products
  '533435': 'Rajahmundry',
  '533436': 'Rajahmundry',
  '533400': 'Rajahmundry',
  '533450': 'Rajahmundry',
  
  // Add more as needed
};

export function getCityFromPincode(pincode: string): string | null {
  // Try exact match
  if (PINCODE_TO_CITY[pincode]) return PINCODE_TO_CITY[pincode];
  // Try partial match (first 3-4 digits)
  const prefix = pincode.slice(0, 3);
  for (const key in PINCODE_TO_CITY) {
    if (key.startsWith(prefix)) return PINCODE_TO_CITY[key];
  }
  return null;
}
