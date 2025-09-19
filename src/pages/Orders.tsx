import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
  Eye
} from 'lucide-react';
import LiveTrackingMap from '@/components/LiveTrackingMap';

interface Order {
  id: string;
  total_price: number;
  payment_method: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'assigned' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'delivery_failed';
  created_at: string;
  address?: string;
  mobile_number?: string;
  estimated_delivery_time?: string;
  actual_delivery_time?: string;
  delivery_rating?: number;
  delivery_feedback?: string;
  order_items: {
    id: string;
    quantity: number;
    price: number;
    products: {
      name: string;
      image_url: string | null;
    };
  }[];
}

interface DeliveryAssignment {
  id: string;
  assigned_at: string;
  pickup_time?: string;
  delivery_time?: string;
  delivery_notes?: string;
  delivery_boys: {
    name: string;
    mobile_number: string;
    vehicle_type: string;
    vehicle_number?: string;
    rating?: number;
    current_location_lat?: number;
    current_location_lng?: number;
  };
}

interface OrderWithDelivery extends Order {
  delivery_assignments?: DeliveryAssignment;
}

const Orders = () => {
  const [orders, setOrders] = useState<OrderWithDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithDelivery | null>(null);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [liveTrackingOrder, setLiveTrackingOrder] = useState<OrderWithDelivery | null>(null);
  const [isLiveTrackingOpen, setIsLiveTrackingOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            id,
            quantity,
            price,
            products (
              name,
              image_url
            )
          ),
          delivery_assignments (
            id,
            assigned_at,
            pickup_time,
            delivery_time,
            delivery_notes,
            delivery_boys (
              name,
              mobile_number,
              vehicle_type,
              vehicle_number,
              rating,
              current_location_lat,
              current_location_lng
            )
          )
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'confirmed': return 'default';
      case 'preparing': return 'default';
      case 'assigned': return 'default';
      case 'out_for_delivery': return 'default';
      case 'delivered': return 'default';
      case 'cancelled': return 'destructive';
      case 'delivery_failed': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-gray-600';
      case 'confirmed': return 'text-blue-600';
      case 'preparing': return 'text-yellow-600';
      case 'assigned': return 'text-purple-600';
      case 'out_for_delivery': return 'text-orange-600';
      case 'delivered': return 'text-green-600';
      case 'cancelled': return 'text-red-600';
      case 'delivery_failed': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return Clock;
      case 'confirmed': return CheckCircle;
      case 'preparing': return Package;
      case 'assigned': return User;
      case 'out_for_delivery': return Truck;
      case 'delivered': return CheckCircle;
      case 'cancelled': return CheckCircle;
      case 'delivery_failed': return CheckCircle;
      default: return Clock;
    }
  };

  const getDeliveryProgress = (status: string) => {
    const steps = ['confirmed', 'preparing', 'assigned', 'out_for_delivery', 'delivered'];
    const currentIndex = steps.indexOf(status);
    return currentIndex >= 0 ? currentIndex + 1 : 0;
  };

  const openTrackingDialog = (order: OrderWithDelivery) => {
    setSelectedOrder(order);
    setIsTrackingOpen(true);
  };

  const openLiveTracking = (order: OrderWithDelivery) => {
    setLiveTrackingOrder(order);
    setIsLiveTrackingOpen(true);
  };

  const formatStatusText = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-6 bg-muted rounded w-1/3"></div>
              <div className="h-4 bg-muted rounded w-1/4"></div>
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
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Orders Yet</h2>
        <p className="text-muted-foreground">
          You haven't placed any orders yet. Start shopping!
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-primary mb-8">My Orders</h1>
      
      <div className="space-y-6">
        {orders.map((order) => (
          <Card key={order.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">
                    Order #{order.id.substring(0, 8)}
                  </CardTitle>
                  <p className="text-muted-foreground">
                    {format(new Date(order.created_at), 'PPP')}
                  </p>
                </div>
                <div className="text-right space-y-2">
                  <Badge variant={getStatusVariant(order.status)} className={getStatusColor(order.status)}>
                    {formatStatusText(order.status)}
                  </Badge>
                  <p className="text-sm text-muted-foreground">
                    {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                  </p>
                  {(order.status !== 'pending' && order.status !== 'cancelled') && (
                    <div className="space-y-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => openTrackingDialog(order)}
                        className="w-full"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Track Order
                      </Button>
                      
                      {(order.status === 'out_for_delivery' && order.delivery_assignments) && (
                        <Button 
                          variant="default" 
                          size="sm" 
                          onClick={() => openLiveTracking(order)}
                          className="w-full bg-green-600 hover:bg-green-700"
                        >
                          <MapPin className="w-4 h-4 mr-1" />
                          Live Tracking
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-4">
                {/* Delivery Progress Bar for active orders */}
                {order.status !== 'pending' && order.status !== 'cancelled' && order.status !== 'delivery_failed' && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Delivery Progress</span>
                      <span className="font-medium">{getDeliveryProgress(order.status)}/5 steps</span>
                    </div>
                    <Progress value={(getDeliveryProgress(order.status) / 5) * 100} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Confirmed</span>
                      <span>Delivered</span>
                    </div>
                  </div>
                )}

                {/* Delivery Assignment Info */}
                {order.delivery_assignments && (
                  <div className="bg-muted/50 p-3 rounded-lg space-y-2">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-primary" />
                      <span className="font-medium text-sm">Delivery Partner</span>
                    </div>
                    <div className="text-sm space-y-1">
                      <p><strong>Name:</strong> {order.delivery_assignments.delivery_boys?.name}</p>
                      <p><strong>Phone:</strong> {order.delivery_assignments.delivery_boys?.mobile_number}</p>
                      <p><strong>Vehicle:</strong> {order.delivery_assignments.delivery_boys?.vehicle_type} - {order.delivery_assignments.delivery_boys?.vehicle_number}</p>
                    </div>
                  </div>
                )}

                {/* Order Items */}
                <div className="space-y-3">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="flex items-center space-x-3">
                      <img
                        src={item.products.image_url || '/placeholder.svg'}
                        alt={item.products.name}
                        className="w-12 h-12 object-cover rounded"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder.svg';
                        }}
                      />
                      <div className="flex-1">
                        <p className="font-medium">{item.products.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Quantity: {item.quantity} × ₹{item.price.toFixed(2)}
                        </p>
                      </div>
                      <p className="font-medium">
                        ₹{(item.quantity * item.price).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
                
                <div className="border-t pt-3">
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total:</span>
                    <span>₹{order.total_price.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detailed Tracking Dialog */}
      {selectedOrder && (
        <Dialog open={isTrackingOpen} onOpenChange={setIsTrackingOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Order Tracking - #{selectedOrder.id.substring(0, 8)}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Status Timeline */}
              <div className="space-y-4">
                <h3 className="font-semibold">Delivery Status</h3>
                <div className="space-y-3">
                  {['confirmed', 'preparing', 'assigned', 'out_for_delivery', 'delivered'].map((status, index) => {
                    const StatusIcon = getStatusIcon(status);
                    const isCompleted = getDeliveryProgress(selectedOrder.status) > index;
                    const isCurrent = getDeliveryProgress(selectedOrder.status) === index + 1;
                    
                    return (
                      <div key={status} className={`flex items-center space-x-3 ${isCompleted ? 'text-green-600' : isCurrent ? 'text-blue-600' : 'text-gray-400'}`}>
                        <div className={`p-2 rounded-full ${isCompleted ? 'bg-green-100' : isCurrent ? 'bg-blue-100' : 'bg-gray-100'}`}>
                          <StatusIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{formatStatusText(status)}</p>
                          {isCompleted && status === 'confirmed' && <p className="text-xs text-muted-foreground">Order confirmed and being prepared</p>}
                          {isCompleted && status === 'preparing' && <p className="text-xs text-muted-foreground">Items being packed</p>}
                          {isCompleted && status === 'assigned' && <p className="text-xs text-muted-foreground">Delivery partner assigned</p>}
                          {isCompleted && status === 'out_for_delivery' && <p className="text-xs text-muted-foreground">On the way to your location</p>}
                          {isCompleted && status === 'delivered' && <p className="text-xs text-muted-foreground">Order delivered successfully</p>}
                        </div>
                        {isCompleted && <CheckCircle className="w-5 h-5 text-green-600" />}
                        {isCurrent && <Clock className="w-5 h-5 text-blue-600" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              <Separator />

              {/* Delivery Partner Details */}
              {selectedOrder.delivery_assignments && (
                <div className="space-y-4">
                  <h3 className="font-semibold">Delivery Partner</h3>
                  <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-primary/10 rounded-full">
                        <User className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{selectedOrder.delivery_assignments.delivery_boys?.name}</p>
                        <p className="text-sm text-muted-foreground">Delivery Partner</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p className="font-medium">{selectedOrder.delivery_assignments.delivery_boys?.mobile_number}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Vehicle</p>
                        <p className="font-medium">{selectedOrder.delivery_assignments.delivery_boys?.vehicle_type}</p>
                      </div>
                      {selectedOrder.delivery_assignments.delivery_boys?.vehicle_number && (
                        <div>
                          <p className="text-muted-foreground">Vehicle Number</p>
                          <p className="font-medium">{selectedOrder.delivery_assignments.delivery_boys?.vehicle_number}</p>
                        </div>
                      )}
                      {selectedOrder.delivery_assignments.delivery_boys?.rating && (
                        <div>
                          <p className="text-muted-foreground">Rating</p>
                          <div className="flex items-center space-x-1">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium">{selectedOrder.delivery_assignments.delivery_boys?.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Contact Actions */}
                    <div className="flex space-x-2 pt-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Phone className="w-4 h-4 mr-1" />
                        Call
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Message
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <Separator />

              {/* Order Summary */}
              <div className="space-y-4">
                <h3 className="font-semibold">Order Summary</h3>
                <div className="space-y-3">
                  {selectedOrder.order_items.map((item) => (
                    <div key={item.id} className="flex items-center space-x-3">
                      <img
                        src={item.products.image_url || '/placeholder.svg'}
                        alt={item.products.name}
                        className="w-12 h-12 object-cover rounded"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder.svg';
                        }}
                      />
                      <div className="flex-1">
                        <p className="font-medium">{item.products.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} × ₹{item.price.toFixed(2)}
                        </p>
                      </div>
                      <p className="font-medium">₹{(item.quantity * item.price).toFixed(2)}</p>
                    </div>
                  ))}
                  <div className="border-t pt-3">
                    <div className="flex justify-between font-semibold">
                      <span>Total Amount:</span>
                      <span>₹{selectedOrder.total_price.toFixed(2)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Payment: {selectedOrder.payment_method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Live Tracking Dialog */}
      {liveTrackingOrder && liveTrackingOrder.delivery_assignments && (
        <Dialog open={isLiveTrackingOpen} onOpenChange={setIsLiveTrackingOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Live Delivery Tracking - Order #{liveTrackingOrder.id.substring(0, 8)}</DialogTitle>
            </DialogHeader>
            <LiveTrackingMap 
              orderId={liveTrackingOrder.id}
              deliveryAssignmentId={liveTrackingOrder.delivery_assignments.id}
              onClose={() => setIsLiveTrackingOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Orders;