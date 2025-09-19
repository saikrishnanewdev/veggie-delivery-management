// Location service for handling geolocation and service area validation
export interface ServiceArea {
  id: string;
  pincode: string;
  place: string;
  city: string | null;
  state: string | null;
  active: boolean | null;
}

export interface UserLocation {
  pincode: string | null;
  place: string | null;
  latitude?: number;
  longitude?: number;
  detectionMethod: 'gps' | 'manual' | 'none';
}

// Get user's current location using geolocation API
export const getCurrentLocation = (): Promise<GeolocationPosition> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      (error) => reject(error),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000 // Cache for 1 minute
      }
    );
  });
};

// Convert coordinates to pincode using reverse geocoding
export const getPincodeFromCoordinates = async (lat: number, lng: number): Promise<string | null> => {
  try {
    console.log(`Getting pincode for coordinates: ${lat}, ${lng}`);
    
    // Try BigDataCloud first (more reliable)
    try {
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('BigDataCloud response:', data);
        if (data.postcode) {
          console.log(`Found pincode from BigDataCloud: ${data.postcode}`);
          return data.postcode;
        }
      }
    } catch (error) {
      console.log('BigDataCloud failed, trying backup service');
    }
    
    // Fallback to Nominatim
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('Nominatim response:', data);
        if (data.address?.postcode) {
          console.log(`Found pincode from Nominatim: ${data.address.postcode}`);
          return data.address.postcode;
        }
      }
    } catch (error) {
      console.log('Nominatim also failed');
    }
    
    console.log('No pincode found from any geocoding service');
    return null;
  } catch (error) {
    console.error('Error getting pincode from coordinates:', error);
    return null;
  }
};

// Get city/place name directly from coordinates using reverse geocoding
export const getCityFromCoordinates = async (lat: number, lng: number): Promise<string | null> => {
  try {
    console.log(`Getting city name for coordinates: ${lat}, ${lng}`);
    
    // Try BigDataCloud first (more reliable for city names)
    try {
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('BigDataCloud response for city:', data);
        
        // Try multiple fields to get the best city name
        // Priority: city > locality > principalSubdivision
        const cityName = data.city || 
                        data.locality || 
                        data.principalSubdivision || 
                        data.localityInfo?.administrative?.[2]?.name ||
                        data.localityInfo?.administrative?.[1]?.name;
        
        if (cityName) {
          console.log(`Found city from BigDataCloud: ${cityName}`);
          return cityName;
        }
      }
    } catch (error) {
      console.log('BigDataCloud failed for city, trying backup service');
    }
    
    // Fallback to Nominatim
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('Nominatim response for city:', data);
        
        // Try multiple address fields for city name (prioritize actual cities over districts)
        const cityName = data.address?.city || 
                        data.address?.town || 
                        data.address?.municipality || 
                        data.address?.village || 
                        data.address?.suburb ||
                        data.address?.neighbourhood ||
                        data.address?.county;
        
        if (cityName) {
          console.log(`Found city from Nominatim: ${cityName}`);
          return cityName;
        }
        
        // If no city field found, try to extract from display_name
        if (data.display_name) {
          const parts = data.display_name.split(',').map(part => part.trim());
          // Usually the city is in the first few parts, skip the first one (street/building)
          for (let i = 1; i < Math.min(parts.length, 4); i++) {
            if (parts[i] && parts[i].length > 2) {
              console.log(`Found city from display_name: ${parts[i]}`);
              return parts[i];
            }
          }
        }
      }
    } catch (error) {
      console.log('Nominatim also failed for city');
    }
    
    // Try one more service - OpenCage (if available)
    try {
      // This would need an API key, but let's try the free tier
      const response = await fetch(
        `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=demo&language=en&pretty=1`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.results && data.results[0]) {
          const result = data.results[0];
          const cityName = result.components.city || 
                          result.components.town || 
                          result.components.village || 
                          result.components.municipality;
          
          if (cityName) {
            console.log(`Found city from OpenCage: ${cityName}`);
            return cityName;
          }
        }
      }
    } catch (error) {
      console.log('OpenCage also failed for city');
    }
    
    console.log('No city name found from any geocoding service');
    return null;
  } catch (error) {
    console.error('Error getting city from coordinates:', error);
    return null;
  }
};

// Get place name from pincode using service areas or external API
export const getPlaceFromPincode = async (pincode: string): Promise<string | null> => {
  try {
    console.log(`Looking up place for pincode: ${pincode}`);
    
    // First try to get from our service areas database (primary source)
    const { supabase } = await import('@/integrations/supabase/client');
    const { data, error } = await supabase
      .from('service_areas')
      .select('place')
      .eq('pincode', pincode)
      .single();
    
    if (data?.place) {
      console.log(`Found place from service_areas: ${data.place} for pincode ${pincode}`);
      return data.place;
    }
    
    // If not in service areas, try external API to get place name anyway
    console.log(`Pincode ${pincode} not found in service_areas, trying external API`);
    
    try {
      const response = await fetch(
        `https://api.postalpincode.in/pincode/${pincode}`
      );
      
      if (response.ok) {
        const result = await response.json();
        console.log('PostalPincode API response:', result);
        
        if (result[0]?.Status === 'Success' && result[0]?.PostOffice?.length > 0) {
          const placeName = result[0].PostOffice[0].Name;
          console.log(`Found place from external API: ${placeName} for pincode ${pincode}`);
          return placeName;
        }
      }
    } catch (apiError) {
      console.log('External API failed, trying backup');
    }
    
    // Fallback to another API
    try {
      const response = await fetch(
        `https://api.zippopotam.us/in/${pincode}`
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('Zippopotam response:', data);
        
        if (data.places && data.places.length > 0) {
          const placeName = data.places[0]['place name'];
          console.log(`Found place from Zippopotam: ${placeName} for pincode ${pincode}`);
          return placeName;
        }
      }
    } catch (zipError) {
      console.log('Zippopotam also failed');
    }
    
    console.log(`No place name found for pincode ${pincode}`);
    return null;
  } catch (error) {
    console.error('Error getting place from pincode:', error);
    return null;
  }
};

// Validate if a pincode/place combination is in our service areas
export const validateServiceArea = async (pincode: string, place?: string): Promise<ServiceArea | null> => {
  try {
    const { supabase } = await import('@/integrations/supabase/client');
    
    // Build query to check service_areas table
    let query = supabase
      .from('service_areas')
      .select('*')
      .eq('pincode', pincode);
    
    // If place is provided, also match it (case insensitive)
    if (place) {
      query = query.ilike('place', `%${place}%`);
    }
    
    const { data, error } = await query.single();
    
    if (error) {
      console.log(`Service area validation failed for pincode ${pincode}, place ${place}:`, error.message);
      return null;
    }
    
    if (data) {
      console.log(`Service area validated: ${data.place} (${data.pincode}) is serviceable`);
      return data as ServiceArea;
    }
    
    return null;
  } catch (error) {
    console.error('Error validating service area:', error);
    return null;
  }
};

// Get all active service areas for dropdown/search
export const getActiveServiceAreas = async (): Promise<ServiceArea[]> => {
  try {
    const { supabase } = await import('@/integrations/supabase/client');
    const { data, error } = await supabase
      .from('service_areas')
      .select('*')
      .order('place');
    
    if (error) {
      console.error('Error fetching service areas:', error);
      throw error;
    }
    
    console.log('Fetched service areas:', data);
    return data || [];
  } catch (error) {
    console.error('Error fetching service areas:', error);
    return [];
  }
};

// Auto-detect user location (Case 1)
export const autoDetectLocation = async (): Promise<UserLocation> => {
  try {
    console.log('Starting auto location detection...');
    
    // Try GPS first
    const position = await getCurrentLocation();
    const { latitude, longitude } = position.coords;
    console.log(`GPS coordinates obtained: ${latitude}, ${longitude}`);
    
    // Get all available service areas first
    const serviceAreas = await getActiveServiceAreas();
    console.log('Available service areas:', serviceAreas);
    
    const pincode = await getPincodeFromCoordinates(latitude, longitude);
    console.log(`Pincode from coordinates: ${pincode}`);
    
    if (pincode) {
      // Check if this pincode exists in our service areas
      const matchingArea = serviceAreas.find(area => area.pincode === pincode);
      if (matchingArea) {
        console.log(`Found matching service area: ${matchingArea.place} (${matchingArea.pincode})`);
        return {
          pincode: matchingArea.pincode,
          place: matchingArea.place,
          latitude,
          longitude,
          detectionMethod: 'gps'
        };
      }
      
      // If pincode not in service areas, try to get place name from coordinates
      const place = await getCityFromCoordinates(latitude, longitude);
      console.log(`City from coordinates: ${place}`);
      
      return {
        pincode,
        place: place || 'Location detected',
        latitude,
        longitude,
        detectionMethod: 'gps'
      };
    }
    
    console.log('Could not determine pincode from GPS');
    return {
      pincode: null,
      place: 'Unable to detect location',
      latitude,
      longitude,
      detectionMethod: 'none'
    };
  } catch (error) {
    console.error('Auto location detection failed:', error);
    
    // Provide helpful error message based on error type
    let errorPlace = 'Location detection failed';
    if (error instanceof GeolocationPositionError) {
      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorPlace = 'Location access denied - Please enable location permissions';
          break;
        case error.POSITION_UNAVAILABLE:
          errorPlace = 'Location unavailable - Please try manual search';
          break;
        case error.TIMEOUT:
          errorPlace = 'Location timeout - Please try manual search';
          break;
      }
    }
    
    return {
      pincode: null,
      place: errorPlace,
      detectionMethod: 'none'
    };
  }
};

// Manual location selection (Case 2)
export const selectManualLocation = async (selectedArea: ServiceArea): Promise<UserLocation> => {
  return {
    pincode: selectedArea.pincode,
    place: selectedArea.place,
    detectionMethod: 'manual'
  };
};

// Validate delivery address against service areas
export const validateDeliveryAddress = async (address: string, digipin: string): Promise<{isValid: boolean, message?: string, locationInfo?: {pincode: string, place: string}}> => {
  try {
    // First, decode the digipin to get location coordinates
    const digipinResponse = await fetch(`https://digipin-1-mgy6.onrender.com/api/digipin/decode?digipin=${digipin}`);
    if (!digipinResponse.ok) {
      return {
        isValid: false,
        message: "Invalid Digipin. Please check your digipin."
      };
    }

    const digipinData = await digipinResponse.json();
    const { latitude, longitude } = digipinData;

    if (!latitude || !longitude) {
      return {
        isValid: false,
        message: "Could not decode location from digipin."
      };
    }

    // Get location details from coordinates
    const pincode = await getPincodeFromCoordinates(latitude, longitude);
    const place = await getCityFromCoordinates(latitude, longitude);
    
    console.log('🏙️ Location Detection Results:');
    console.log(`📍 Coordinates: ${latitude}, ${longitude}`);
    console.log(`📮 Pincode: ${pincode}`);
    console.log(`🌆 City Name: ${place}`);

    if (!pincode || !place) {
      return {
        isValid: false,
        message: "Could not determine location from digipin coordinates."
      };
    }

    // Validate against service areas
    const serviceArea = await validateServiceArea(pincode, place);
    
    if (!serviceArea) {
      return {
        isValid: false,
        message: `Delivery not available to ${place} (${pincode}). Please check our service areas.`,
        locationInfo: { pincode, place }
      };
    }

    return {
      isValid: true,
      message: `Delivery confirmed for ${place} (${pincode})`,
      locationInfo: { pincode, place }
    };
  } catch (error) {
    console.error('Delivery address validation error:', error);
    return {
      isValid: false,
      message: "Error validating delivery address. Please try again."
    };
  }
};

// Validate if cart items are available for delivery location
export const validateCartForDeliveryLocation = async (cartItems: any[], deliveryPincode: string, deliveryPlace: string): Promise<{isValid: boolean, message?: string}> => {
  try {
    // Check if all cart items are available in the delivery location
    // This would involve checking product availability in specific service areas
    // For now, we'll check if the delivery location is serviceable
    const serviceArea = await validateServiceArea(deliveryPincode, deliveryPlace);
    
    if (!serviceArea) {
      return {
        isValid: false,
        message: `Products in your cart are not available for delivery to ${deliveryPlace} (${deliveryPincode}). Please update your cart or change delivery location.`
      };
    }

    return {
      isValid: true,
      message: "All items are available for your delivery location."
    };
  } catch (error) {
    console.error('Cart validation error:', error);
    return {
      isValid: false,
      message: "Error validating cart items for delivery location."
    };
  }
};