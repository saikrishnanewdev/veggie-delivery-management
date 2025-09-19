import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { locationTracker, LocationData, calculateDistance, formatDistance, getLocationAccuracyText } from '@/lib/locationTracker';
import { format } from 'date-fns';
import { 
  Package, 
  Truck, 
  CheckCircle, 
  Clock, 
  MapPin, 
  Phone, 
  User,
  Star,
  Navigation,
  MessageCircle,
  RefreshCw,
  AlertTriangle,
  Camera,
  Upload,
  Satellite,
  Activity,
  Timer
} from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';

interface DeliveryAssignment {
  id: string;
  order_id: string;
  delivery_boy_id: string;
  assigned_at: string;
  pickup_time?: string;
  delivery_time?: string;
  delivery_notes?: string;
  customer_rating?: number;
  customer_feedback?: string;
  delivery_boy_notes?: string;
  created_at: string;
  orders: {
    id: string;
    total_price: number;
    payment_method: string;
    status: string;
    created_at: string;
    address: string;
    mobile_number: string;
    delivery_notes?: string;
    order_items: Array<{
      id: string;
      quantity: number;
      price: number;
      products: {
        name: string;
        image_url: string;
      };
    }>;
  };
}

type DeliveryTracking = {
  id: string;
  delivery_assignment_id: string;
  status: string;
  timestamp: string;
  location_lat?: number;
  location_lng?: number;
  notes?: string;
  proof_image_url?: string;
};

const DeliveryDashboard = () => {
  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<DeliveryAssignment | null>(null);
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{lat: number; lng: number} | null>(null);
  const [isLocationTracking, setIsLocationTracking] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [trackingAssignmentId, setTrackingAssignmentId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchAssignments();
      getCurrentLocation();
      
      // Check if already tracking
      if (locationTracker.tracking) {
        setIsLocationTracking(true);
        setTrackingAssignmentId(locationTracker.currentAssignmentId);
      }
    }

    // Cleanup on unmount
    return () => {
      if (locationTracker.tracking) {
        locationTracker.stopTracking();
      }
    };
  }, [user]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  const fetchAssignments = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // First get the delivery boy ID
      const { data: deliveryBoy } = await supabase
        .from('delivery_boys')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!deliveryBoy) {
        setLoading(false);
        return;
      }

      // Get assignments (we'll filter by order status after getting order data)
      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from('delivery_assignments')
        .select('*')
        .eq('delivery_boy_id', deliveryBoy.id)
        .order('assigned_at', { ascending: true });

      if (assignmentsError) {
        console.error('Error fetching assignments:', assignmentsError);
        setLoading(false);
        return;
      }

      // Get order details for each assignment
      const assignmentsWithOrders: DeliveryAssignment[] = [];
      
      for (const assignment of assignmentsData || []) {
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .select(`
            id,
            total_price,
            payment_method,
            status,
            created_at,
            address,
            mobile_number,
            delivery_notes,
            order_items (
              id,
              quantity,
              price,
              products (
                name,
                image_url
              )
            )
          `)
          .eq('id', assignment.order_id)
          .single();

        if (!orderError && orderData && ['assigned', 'preparing', 'out_for_delivery'].includes(orderData.status)) {
          assignmentsWithOrders.push({
            id: assignment.id,
            order_id: assignment.order_id,
            delivery_boy_id: assignment.delivery_boy_id,
            assigned_at: assignment.assigned_at,
            pickup_time: assignment.pickup_time,
            delivery_time: assignment.delivery_time,
            delivery_notes: assignment.delivery_notes,
            customer_rating: assignment.customer_rating,
            customer_feedback: assignment.customer_feedback,
            delivery_boy_notes: assignment.delivery_boy_notes,
            created_at: assignment.created_at,
            orders: orderData as any
          });
        }
      }

      setAssignments(assignmentsWithOrders);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateDeliveryStatus = async () => {
    if (!selectedAssignment || !statusUpdate) return;

    try {
      // Update delivery assignment status
      const { error: assignmentError } = await supabase
        .from('delivery_assignments')
        .update({ 
          status: statusUpdate,
          delivery_notes: deliveryNotes || null,
          pickup_time: statusUpdate === 'picked_up' ? new Date().toISOString() : selectedAssignment.pickup_time,
          delivery_time: statusUpdate === 'delivered' ? new Date().toISOString() : null
        })
        .eq('id', selectedAssignment.id);

      if (assignmentError) {
        console.error('Error updating assignment:', assignmentError);
        return;
      }

      // Update order status
      const orderStatus = getOrderStatusFromDeliveryStatus(statusUpdate);
      const { error: orderError } = await supabase
        .from('orders')
        .update({ status: orderStatus })
        .eq('id', selectedAssignment.order_id);

      if (orderError) {
        console.error('Error updating order:', orderError);
        return;
      }

      // Add tracking entry
      const trackingData: any = {
        delivery_assignment_id: selectedAssignment.id,
        status: statusUpdate,
        timestamp: new Date().toISOString(),
        notes: deliveryNotes || null
      };

      if (currentLocation) {
        trackingData.location_lat = currentLocation.lat;
        trackingData.location_lng = currentLocation.lng;
      }

      // Handle proof image upload for delivered status
      if (statusUpdate === 'delivered' && proofImage) {
        const fileExt = proofImage.name.split('.').pop();
        const fileName = `delivery-proof-${selectedAssignment.id}-${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('delivery-proofs')
          .upload(fileName, proofImage);

        if (!uploadError && uploadData) {
          const { data: urlData } = supabase.storage
            .from('delivery-proofs')
            .getPublicUrl(fileName);
          
          trackingData.proof_image_url = urlData.publicUrl;
        }
      }

      const { error: trackingError } = await supabase
        .from('delivery_tracking')
        .insert(trackingData);

      if (trackingError) {
        console.error('Error adding tracking:', trackingError);
      }

      // Refresh assignments
      await fetchAssignments();
      
      // Reset form
      setSelectedAssignment(null);
      setStatusUpdate('');
      setDeliveryNotes('');
      setProofImage(null);
      setIsUpdateDialogOpen(false);

    } catch (error) {
      console.error('Error updating delivery status:', error);
    }
  };

  const getOrderStatusFromDeliveryStatus = (deliveryStatus: string) => {
    switch (deliveryStatus) {
      case 'picked_up': return 'preparing';
      case 'out_for_delivery': return 'out_for_delivery';
      case 'delivered': return 'delivered';
      case 'failed': return 'delivery_failed';
      default: return 'assigned';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'picked_up': return 'bg-yellow-100 text-yellow-800';
      case 'out_for_delivery': return 'bg-orange-100 text-orange-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'assigned': return Clock;
      case 'picked_up': return Package;
      case 'out_for_delivery': return Truck;
      case 'delivered': return CheckCircle;
      case 'failed': return AlertTriangle;
      default: return Clock;
    }
  };

  const formatStatusText = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const openUpdateDialog = (assignment: DeliveryAssignment) => {
    setSelectedAssignment(assignment);
    setStatusUpdate('');
    setDeliveryNotes('');
    setProofImage(null);
    setIsUpdateDialogOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProofImage(file);
    }
  };

  // Location tracking functions
  const startLocationTracking = async (assignmentId: string) => {
    try {
      const success = await locationTracker.startTracking(assignmentId);
      if (success) {
        setIsLocationTracking(true);
        setTrackingAssignmentId(assignmentId);
        
        // Get initial location for accuracy display
        const location = await locationTracker.getCurrentPosition();
        setCurrentLocation({ lat: location.latitude, lng: location.longitude });
        setLocationAccuracy(location.accuracy);
      }
    } catch (error) {
      console.error('Failed to start location tracking:', error);
      alert('Unable to start location tracking. Please check location permissions.');
    }
  };

  const stopLocationTracking = () => {
    locationTracker.stopTracking();
    setIsLocationTracking(false);
    setTrackingAssignmentId(null);
    setLocationAccuracy(null);
  };

  const refreshCurrentLocation = async () => {
    try {
      const location = await locationTracker.getCurrentPosition();
      setCurrentLocation({ lat: location.latitude, lng: location.longitude });
      setLocationAccuracy(location.accuracy);
    } catch (error) {
      console.error('Failed to get current location:', error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 p-4">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mb-6"></div>
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="mb-4">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-1/2"></div>
                <div className="h-4 bg-muted rounded w-1/3"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Alert className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Please log in to access the delivery dashboard.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Delivery Dashboard</h1>
          <p className="text-muted-foreground">Manage your delivery assignments</p>
        </div>
        <Button onClick={fetchAssignments} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Deliveries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assignments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Pickup
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {assignments.filter(a => a.orders.status === 'assigned').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Out for Delivery
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {assignments.filter(a => a.orders.status === 'out_for_delivery').length}
            </div>
          </CardContent>
        </Card>
        <Card className={`${isLocationTracking ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
              <Satellite className="w-4 h-4 mr-1" />
              Location Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className={`text-sm font-medium ${isLocationTracking ? 'text-green-700' : 'text-orange-700'}`}>
                {isLocationTracking ? 'Tracking Active' : 'Not Tracking'}
              </div>
              {isLocationTracking && locationAccuracy && (
                <div className="text-xs text-muted-foreground">
                  Accuracy: {getLocationAccuracyText(locationAccuracy)}
                </div>
              )}
              {currentLocation && (
                <div className="text-xs text-muted-foreground">
                  {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Assignments */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Active Assignments</h2>
        
        {assignments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Truck className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Active Deliveries</h3>
              <p className="text-muted-foreground">
                You don't have any active delivery assignments at the moment.
              </p>
            </CardContent>
          </Card>
        ) : (
          assignments.map((assignment) => {
            const StatusIcon = getStatusIcon(assignment.orders.status);
            
            return (
              <Card key={assignment.id} className="overflow-hidden">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-full ${getStatusColor(assignment.orders.status)}`}>
                        <StatusIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">
                          Order #{assignment.orders.id.substring(0, 8)}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Assigned {format(new Date(assignment.assigned_at), 'MMM dd, HH:mm')}
                        </p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(assignment.orders.status)}>
                      {formatStatusText(assignment.orders.status)}
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Customer Info */}
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <User className="w-4 h-4 text-primary" />
                      <span className="font-medium text-sm">Customer Details</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      <div>
                        <p><strong>Phone:</strong> {assignment.orders.mobile_number}</p>
                      </div>
                      <div>
                        <p><strong>Payment:</strong> {assignment.orders.payment_method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}</p>
                        <p><strong>Amount:</strong> ₹{assignment.orders.total_price.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Delivery Address */}
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 text-primary mt-1" />
                    <div>
                      <p className="font-medium text-sm">Delivery Address:</p>
                      <p className="text-sm text-muted-foreground">{assignment.orders.address}</p>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div>
                    <p className="font-medium text-sm mb-2">Order Items:</p>
                    <div className="space-y-2">
                      {assignment.orders.order_items.map((item) => (
                        <div key={item.id} className="flex items-center space-x-3 bg-background p-2 rounded">
                          <img
                            src={item.products.image_url || '/placeholder.svg'}
                            alt={item.products.name}
                            className="w-10 h-10 object-cover rounded"
                            onError={(e) => {
                              e.currentTarget.src = '/placeholder.svg';
                            }}
                          />
                          <div className="flex-1">
                            <p className="font-medium text-sm">{item.products.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.quantity} × ₹{item.price.toFixed(2)}
                            </p>
                          </div>
                          <p className="text-sm font-medium">
                            ₹{(item.quantity * item.price).toFixed(2)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    {/* Location Tracking Controls */}
                    <div className="flex items-center justify-between p-2 bg-muted/30 rounded">
                      <div className="flex items-center space-x-2">
                        <Activity className={`w-4 h-4 ${trackingAssignmentId === assignment.id ? 'text-green-600' : 'text-gray-400'}`} />
                        <span className="text-sm font-medium">
                          {trackingAssignmentId === assignment.id ? 'Location Tracking Active' : 'Location Tracking'}
                        </span>
                      </div>
                      {trackingAssignmentId === assignment.id ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={stopLocationTracking}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Stop Tracking
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startLocationTracking(assignment.id)}
                          disabled={isLocationTracking}
                          className="text-green-600 border-green-200 hover:bg-green-50"
                        >
                          Start Tracking
                        </Button>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button 
                        onClick={() => openUpdateDialog(assignment)}
                        className="flex-1"
                        variant={assignment.orders.status === 'assigned' ? 'default' : 'outline'}
                      >
                        <Package className="w-4 h-4 mr-1" />
                        Update Status
                      </Button>
                      <Button variant="outline" size="sm">
                        <Phone className="w-4 h-4 mr-1" />
                        Call
                      </Button>
                      <Button variant="outline" size="sm">
                        <Navigation className="w-4 h-4 mr-1" />
                        Navigate
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Status Update Dialog */}
      {selectedAssignment && (
        <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Update Delivery Status</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="status">New Status</Label>
                <Select value={statusUpdate} onValueChange={setStatusUpdate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedAssignment.orders.status === 'assigned' && (
                      <SelectItem value="picked_up">Picked Up</SelectItem>
                    )}
                    {(selectedAssignment.orders.status === 'preparing' || selectedAssignment.orders.status === 'assigned') && (
                      <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                    )}
                    {selectedAssignment.orders.status !== 'delivered' && (
                      <>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="failed">Delivery Failed</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes">Delivery Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Add any delivery notes or customer feedback..."
                  rows={3}
                />
              </div>

              {statusUpdate === 'delivered' && (
                <div>
                  <Label htmlFor="proof">Proof of Delivery (Optional)</Label>
                  <div className="mt-2">
                    <Input
                      id="proof"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="mb-2"
                    />
                    {proofImage && (
                      <p className="text-sm text-muted-foreground">
                        Selected: {proofImage.name}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex space-x-2 pt-4">
                <Button
                  onClick={() => setIsUpdateDialogOpen(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={updateDeliveryStatus}
                  disabled={!statusUpdate}
                  className="flex-1"
                >
                  Update Status
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default DeliveryDashboard;