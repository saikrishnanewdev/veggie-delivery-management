import { Link, useNavigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ShoppingCart, User, LogOut, Settings, Truck, MapPin, Navigation, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { useLocation } from '@/context/EnhancedLocationContext';
import { supabase } from '@/integrations/supabase/client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const { user, isAdmin, signOut } = useAuth();
  const { totalItems } = useCart();
  const { 
    userLocation, 
    serviceArea, 
    serviceAreas, 
    isInServiceArea, 
    isLocationLoading,
    detectLocation,
    selectLocation 
  } = useLocation();
  const navigate = useNavigate();
  const [isDeliveryBoy, setIsDeliveryBoy] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);

  useEffect(() => {
    const checkDeliveryBoyStatus = async () => {
      if (user) {
        const { data } = await supabase
          .from('delivery_boys')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        setIsDeliveryBoy(!!data);
      }
    };
    
    checkDeliveryBoyStatus();
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleLocationDetect = async () => {
    await detectLocation();
  };

  const filteredAreas = serviceAreas.filter(area =>
    area.place.toLowerCase().includes(searchTerm.toLowerCase()) ||
    area.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="font-bold text-xl text-primary">Veggie Van</span>
          </Link>

          {/* Location Display & Search */}
          <div className="flex items-center space-x-3">
            {userLocation ? (
              <div className="flex items-center space-x-2 text-sm">
                <MapPin className="h-4 w-4 text-primary" />
                <div className="flex items-center space-x-2">
                  <span className="font-medium">
                    {userLocation.place || 'Location'}
                  </span>
                  {isInServiceArea ? (
                    <Badge variant="default" className="bg-green-100 text-green-800 text-xs">
                      Serviceable
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="text-xs">
                      Not Serviceable
                    </Badge>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>Select Location</span>
              </div>
            )}

            {/* Location Action Buttons */}
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleLocationDetect}
                disabled={isLocationLoading}
                className="text-xs"
              >
                <Navigation className="h-3 w-3 mr-1" />
                {isLocationLoading ? 'Detecting...' : 'Auto'}
              </Button>

              {!isSearchActive ? (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-xs"
                  onClick={() => setIsSearchActive(true)}
                >
                  <Search className="h-3 w-3 mr-1" />
                  Search
                </Button>
              ) : (
                <div className="relative">
                  <Input
                    placeholder="Type location (e.g., j for Jaggampeta)"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                    className="w-64 text-xs"
                    onBlur={() => {
                      if (!searchTerm) {
                        setIsSearchActive(false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setSearchTerm('');
                        setIsSearchActive(false);
                      }
                    }}
                  />
                  
                  {/* Search Results Dropdown */}
                  {searchTerm && filteredAreas.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-50 max-h-48 overflow-y-auto">
                      {filteredAreas.map((area) => (
                        <div
                          key={area.id}
                          className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                          onClick={async () => {
                            await selectLocation(area);
                            setSearchTerm('');
                            setIsSearchActive(false);
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-medium">{area.place}</span>
                            <span className="text-sm text-muted-foreground">{area.city}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {searchTerm && filteredAreas.length === 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-50 p-3 text-center text-muted-foreground">
                      No locations found for "{searchTerm}"
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Link to="/cart">
              <Button variant="outline" size="sm" className="relative">
                <ShoppingCart className="h-4 w-4" />
                {totalItems > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    {totalItems}
                  </Badge>
                )}
              </Button>
            </Link>

            {user ? (
              <div className="flex items-center space-x-2">
                {isAdmin && (
                  <Link to="/admin">
                    <Button variant="outline" size="sm">
                      <Settings className="h-4 w-4 mr-2" />
                      Admin
                    </Button>
                  </Link>
                )}

                {isDeliveryBoy && (
                  <Link to="/delivery">
                    <Button variant="outline" size="sm">
                      <Truck className="h-4 w-4 mr-2" />
                      Delivery
                    </Button>
                  </Link>
                )}

                <Link to="/orders">
                  <Button variant="outline" size="sm">
                    Orders
                  </Button>
                </Link>

                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <Link to="/auth">
                <Button variant="outline" size="sm">
                  <User className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;