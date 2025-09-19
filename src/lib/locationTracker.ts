// Location tracking service for delivery partners
import { supabase } from '@/integrations/supabase/client';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: Date;
  delivery_assignment_id?: string;
  status?: string;
  notes?: string;
}

export class LocationTracker {
  private watchId: number | null = null;
  private isTracking: boolean = false;
  private deliveryAssignmentId: string | null = null;
  private updateInterval: number = 30000; // 30 seconds
  private lastUpdateTime: number = 0;

  constructor() {
    this.checkGeolocationSupport();
  }

  private checkGeolocationSupport(): boolean {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser');
      return false;
    }
    return true;
  }

  // Start tracking location for a specific delivery assignment
  startTracking(assignmentId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this.checkGeolocationSupport()) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      if (this.isTracking) {
        this.stopTracking();
      }

      this.deliveryAssignmentId = assignmentId;

      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      };

      // Get initial position
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          await this.updateLocation(position);
          
          // Start watching position
          this.watchId = navigator.geolocation.watchPosition(
            this.handleLocationUpdate.bind(this),
            this.handleLocationError.bind(this),
            options
          );
          
          this.isTracking = true;
          console.log('Location tracking started for assignment:', assignmentId);
          resolve(true);
        },
        (error) => {
          console.error('Error getting initial position:', error);
          reject(error);
        },
        options
      );
    });
  }

  // Stop tracking location
  stopTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;
    this.deliveryAssignmentId = null;
    console.log('Location tracking stopped');
  }

  // Handle location updates
  private async handleLocationUpdate(position: GeolocationPosition): Promise<void> {
    const now = Date.now();
    
    // Throttle updates to avoid excessive database writes
    if (now - this.lastUpdateTime < this.updateInterval) {
      return;
    }

    await this.updateLocation(position);
    this.lastUpdateTime = now;
  }

  // Handle location errors
  private handleLocationError(error: GeolocationPositionError): void {
    console.error('Location tracking error:', error);
    
    switch (error.code) {
      case error.PERMISSION_DENIED:
        console.error('Location access denied by user');
        break;
      case error.POSITION_UNAVAILABLE:
        console.error('Location information unavailable');
        break;
      case error.TIMEOUT:
        console.error('Location request timed out');
        break;
    }
  }

  // Update location in database
  private async updateLocation(position: GeolocationPosition): Promise<void> {
    if (!this.deliveryAssignmentId) return;

    const locationData: LocationData = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      timestamp: new Date(position.timestamp),
      delivery_assignment_id: this.deliveryAssignmentId
    };

    try {
      // Update delivery boy's current location
      const { data: deliveryBoy } = await supabase
        .from('delivery_boys')
        .select('id, user_id')
        .eq('id', (await this.getDeliveryBoyId()))
        .single();

      if (deliveryBoy) {
        await supabase
          .from('delivery_boys')
          .update({
            current_location_lat: locationData.latitude,
            current_location_lng: locationData.longitude,
            updated_at: new Date().toISOString()
          })
          .eq('id', deliveryBoy.id);
      }

      // Add tracking entry
      const { error: trackingError } = await supabase
        .from('delivery_tracking')
        .insert({
          delivery_assignment_id: this.deliveryAssignmentId,
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          timestamp: locationData.timestamp.toISOString(),
          notes: 'Auto location update'
        });

      if (trackingError) {
        console.error('Error saving location tracking:', trackingError);
      } else {
        console.log('Location updated successfully:', locationData);
      }
    } catch (error) {
      console.error('Error updating location:', error);
    }
  }

  // Get delivery boy ID for current user
  private async getDeliveryBoyId(): Promise<string | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data } = await supabase
        .from('delivery_boys')
        .select('id')
        .eq('user_id', user.id)
        .single();

      return data?.id || null;
    } catch (error) {
      console.error('Error getting delivery boy ID:', error);
      return null;
    }
  }

  // Get current position once
  getCurrentPosition(): Promise<LocationData> {
    return new Promise((resolve, reject) => {
      if (!this.checkGeolocationSupport()) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: new Date(position.timestamp)
          });
        },
        reject,
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5000
        }
      );
    });
  }

  // Check if currently tracking
  get tracking(): boolean {
    return this.isTracking;
  }

  // Get current assignment ID being tracked
  get currentAssignmentId(): string | null {
    return this.deliveryAssignmentId;
  }

  // Update tracking interval
  setUpdateInterval(intervalMs: number): void {
    this.updateInterval = intervalMs;
  }
}

// Export singleton instance
export const locationTracker = new LocationTracker();

// Utility functions for location calculations
export const calculateDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
};

export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm.toFixed(1)}km`;
};

export const getLocationAccuracyText = (accuracy?: number): string => {
  if (!accuracy) return 'Unknown accuracy';
  
  if (accuracy <= 5) return 'Very High';
  if (accuracy <= 10) return 'High';
  if (accuracy <= 20) return 'Medium';
  if (accuracy <= 50) return 'Low';
  return 'Very Low';
};