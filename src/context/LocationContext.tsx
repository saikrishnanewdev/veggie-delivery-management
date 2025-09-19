import React, { createContext, useContext, useState } from 'react';

interface LocationContextType {
  manualPlace: string;
  setManualPlace: (place: string) => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [manualPlace, setManualPlace] = useState('');
  return (
    <LocationContext.Provider value={{ manualPlace, setManualPlace }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationContext = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used within a LocationProvider');
  return ctx;
};
