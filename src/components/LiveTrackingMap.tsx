import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { 
  MapPin, 
  Truck, 
  Clock, 
  Navigation, 
  Activity,
  RefreshCw,
  Phone,
  MessageCircle
} from 'lucide-react';
import { calculateDistance, formatDistance } from '@/lib/locationTracker';

interface LiveTrackingProps {
  orderId: string;
  deliveryAssignmentId: string;
  onClose: () => void;
}

interface TrackingData {
  id: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  notes?: string;
}

interface DeliveryBoyLocation {
  name: string;
  mobile_number: string;
  vehicle_type: string;
  current_location_lat?: number;
  current_location_lng?: number;
  updated_at: string;
}

const LiveTrackingMap = ({ orderId, deliveryAssignmentId, onClose }: LiveTrackingProps) => {
  const [trackingData, setTrackingData] = useState<TrackingData[]>([]);
  const [deliveryBoy, setDeliveryBoy] = useState<DeliveryBoyLocation | null>(null);
  const [customerLocation, setCustomerLocation] = useState<{lat: number; lng: number} | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchTrackingData();
    fetchDeliveryBoyLocation();
    
    // Set up auto-refresh interval
    let interval: NodeJS.Timeout | null = null;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchTrackingData();
        fetchDeliveryBoyLocation();
      }, 15000); // Refresh every 15 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [deliveryAssignmentId, autoRefresh]);

  const fetchTrackingData = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_tracking')
        .select('*')
        .eq('delivery_assignment_id', deliveryAssignmentId)
        .order('timestamp', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching tracking data:', error);
      } else {
        setTrackingData(data || []);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchDeliveryBoyLocation = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_assignments')
        .select(`
          delivery_boys (
            name,
            mobile_number,
            vehicle_type,
            current_location_lat,
            current_location_lng,
            updated_at
          )
        `)
        .eq('id', deliveryAssignmentId)
        .single();

      if (error) {
        console.error('Error fetching delivery boy location:', error);
      } else if (data?.delivery_boys) {
        setDeliveryBoy(data.delivery_boys as DeliveryBoyLocation);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCustomerLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting customer location:', error);
        }
      );
    }
  };

  const calculateETA = (): string => {
    if (!deliveryBoy?.current_location_lat || !deliveryBoy?.current_location_lng || !customerLocation) {
      return 'Calculating...';
    }

    const distance = calculateDistance(
      deliveryBoy.current_location_lat,
      deliveryBoy.current_location_lng,
      customerLocation.lat,
      customerLocation.lng
    );

    // Estimate based on vehicle type and distance
    const avgSpeed = deliveryBoy.vehicle_type === 'bike' ? 25 : 
                    deliveryBoy.vehicle_type === 'auto' ? 20 : 15; // km/h
    
    const timeInMinutes = Math.round((distance / avgSpeed) * 60);
    
    if (timeInMinutes < 1) return 'Arriving soon';
    if (timeInMinutes < 60) return `${timeInMinutes} minutes`;
    
    const hours = Math.floor(timeInMinutes / 60);
    const minutes = timeInMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  const getDeliveryBoyDistance = (): string => {
    if (!deliveryBoy?.current_location_lat || !deliveryBoy?.current_location_lng || !customerLocation) {
      return 'Unknown distance';
    }

    const distance = calculateDistance(
      deliveryBoy.current_location_lat,
      deliveryBoy.current_location_lng,
      customerLocation.lat,
      customerLocation.lng
    );

    return formatDistance(distance);
  };

  if (loading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="w-5 h-5 mr-2 animate-pulse" />
            Loading Live Tracking...
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-4 bg-muted rounded animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Activity className="w-5 h-5 mr-2 text-green-600" />
            Live Delivery Tracking
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant={autoRefresh ? 'default' : 'secondary'}>
              {autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
        {lastUpdate && (
          <p className="text-sm text-muted-foreground">
            Last updated: {format(lastUpdate, 'HH:mm:ss')}
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Delivery Partner Status */}
        {deliveryBoy && (
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold flex items-center">
                <Truck className="w-4 h-4 mr-2" />
                Delivery Partner
              </h3>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm">
                  <Phone className="w-4 h-4 mr-1" />
                  Call
                </Button>
                <Button variant="outline" size="sm">
                  <MessageCircle className="w-4 h-4 mr-1" />
                  Message
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Name</p>
                <p className="font-medium">{deliveryBoy.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Vehicle</p>
                <p className="font-medium capitalize">{deliveryBoy.vehicle_type}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="font-medium">{deliveryBoy.mobile_number}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Distance</p>
                <p className="font-medium">{getDeliveryBoyDistance()}</p>
              </div>
            </div>

            {deliveryBoy.current_location_lat && deliveryBoy.current_location_lng && (
              <div className="mt-3 p-3 bg-white rounded border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-600">
                      📍 Current Location
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {deliveryBoy.current_location_lat.toFixed(6)}, {deliveryBoy.current_location_lng.toFixed(6)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">ETA</p>
                    <p className="text-lg font-bold text-blue-600">{calculateETA()}</p>
                  </div>
                </div>
                
                {!customerLocation && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={getCurrentUserLocation}
                    className="mt-2 w-full"
                  >
                    <MapPin className="w-4 h-4 mr-1" />
                    Share My Location for Accurate ETA
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        <Separator />

        {/* Recent Location Updates */}
        <div>
          <h3 className="font-semibold mb-3 flex items-center">
            <Navigation className="w-4 h-4 mr-2" />
            Recent Location Updates
          </h3>
          
          {trackingData.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {trackingData.map((track, index) => (
                <div
                  key={track.id}
                  className={`p-3 rounded border ${index === 0 ? 'bg-green-50 border-green-200' : 'bg-gray-50'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <MapPin className={`w-4 h-4 ${index === 0 ? 'text-green-600' : 'text-gray-500'}`} />
                      <div>
                        <p className="text-sm font-medium">
                          {index === 0 ? 'Current Position' : `Position Update ${index + 1}`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {track.latitude.toFixed(6)}, {track.longitude.toFixed(6)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(track.timestamp), 'HH:mm:ss')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(track.timestamp), 'MMM dd')}
                      </p>
                    </div>
                  </div>
                  {track.notes && (
                    <p className="text-xs text-muted-foreground mt-1 ml-6">
                      {track.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No location updates available yet</p>
              <p className="text-xs">Tracking will appear once delivery partner starts location sharing</p>
            </div>
          )}
        </div>

        {/* Map Integration Placeholder */}
        <div className="bg-muted/30 p-8 rounded-lg text-center">
          <MapPin className="w-12 h-12 mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">Interactive Map</p>
          <p className="text-xs text-muted-foreground">
            Map integration with Google Maps/OpenStreetMap can be added here
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default LiveTrackingMap;