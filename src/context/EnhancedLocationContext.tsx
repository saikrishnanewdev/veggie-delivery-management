import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  UserLocation, 
  ServiceArea, 
  autoDetectLocation, 
  validateServiceArea,
  getActiveServiceAreas,
  selectManualLocation 
} from '@/lib/locationService';

interface LocationContextType {
  userLocation: UserLocation | null;
  serviceArea: ServiceArea | null;
  serviceAreas: ServiceArea[];
  isLocationLoading: boolean;
  isInServiceArea: boolean;
  locationError: string | null;
  detectLocation: () => Promise<void>;
  selectLocation: (area: ServiceArea) => Promise<void>;
  clearLocation: () => void;
  refreshServiceAreas: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

interface LocationProviderProps {
  children: ReactNode;
}

export const LocationProvider = ({ children }: LocationProviderProps) => {
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [serviceArea, setServiceArea] = useState<ServiceArea | null>(null);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // If we have a service area, consider it serviceable (active field might be NULL)
  const isInServiceArea = serviceArea !== null;

  // Load service areas on mount
  useEffect(() => {
    refreshServiceAreas();
  }, []);

  // Auto-detect location on mount (Case 1)
  useEffect(() => {
    detectLocation();
  }, []);

  const detectLocation = async () => {
    setIsLocationLoading(true);
    setLocationError(null);
    
    try {
      const location = await autoDetectLocation();
      setUserLocation(location);
      
      if (location.pincode) {
        const area = await validateServiceArea(location.pincode, location.place || undefined);
        setServiceArea(area);
        
        if (!area) {
          setLocationError(`Sorry, we don't deliver to ${location.place || location.pincode} yet.`);
        }
      } else {
        setLocationError('Could not detect your location. Please select manually.');
      }
    } catch (error) {
      console.error('Location detection error:', error);
      setLocationError('Location detection failed. Please select manually.');
    } finally {
      setIsLocationLoading(false);
    }
  };

  const selectLocation = async (area: ServiceArea) => {
    setIsLocationLoading(true);
    setLocationError(null);
    
    try {
      const location = await selectManualLocation(area);
      setUserLocation(location);
      setServiceArea(area);
    } catch (error) {
      console.error('Manual location selection error:', error);
      setLocationError('Failed to select location. Please try again.');
    } finally {
      setIsLocationLoading(false);
    }
  };

  const clearLocation = () => {
    setUserLocation(null);
    setServiceArea(null);
    setLocationError(null);
  };

  const refreshServiceAreas = async () => {
    try {
      const areas = await getActiveServiceAreas();
      setServiceAreas(areas);
    } catch (error) {
      console.error('Error loading service areas:', error);
    }
  };

  const value: LocationContextType = {
    userLocation,
    serviceArea,
    serviceAreas,
    isLocationLoading,
    isInServiceArea,
    locationError,
    detectLocation,
    selectLocation,
    clearLocation,
    refreshServiceAreas,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};