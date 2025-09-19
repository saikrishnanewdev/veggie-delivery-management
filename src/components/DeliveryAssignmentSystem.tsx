import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Tables } from '@/integrations/supabase/types';
import { format } from 'date-fns';
import { 
  Truck, 
  Clock, 
  MapPin, 
  Phone, 
  Package, 
  User, 
  CheckCircle, 
  AlertCircle,
  Plus,
  Calendar,
  Star
} from 'lucide-react';

type Order = Tables<'orders'> & {
  users: {
    name: string;
    mobile_number: string;
  };
  order_items: {
    quantity: number;
    price: number;
    products: {
      name: string;
    };
  }[];
};

type DeliveryBoy = Tables<'delivery_boys'>;

type DeliveryAssignment = Tables<'delivery_assignments'> & {
  orders: Order;
  delivery_boys: DeliveryBoy;
};

interface AssignmentFormData {
  delivery_boy_id: string;
  delivery_notes: string;
  estimated_delivery_time: string;
}

const DeliveryAssignmentSystem = () => {
  const [unassignedOrders, setUnassignedOrders] = useState<Order[]>([]);
  const [assignedOrders, setAssignedOrders] = useState<DeliveryAssignment[]>([]);
  const [deliveryBoys, setDeliveryBoys] = useState<DeliveryBoy[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [formData, setFormData] = useState<AssignmentFormData>({
    delivery_boy_id: '',
    delivery_notes: '',
    estimated_delivery_time: ''
  });
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      await Promise.all([
        fetchUnassignedOrders(),
        fetchAssignedOrders(),
        fetchDeliveryBoys()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnassignedOrders = async () => {
    try {
      console.log('🔍 Fetching unassigned orders...');
      
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          users!orders_user_id_fkey (
            name,
            mobile_number
          ),
          order_items (
            quantity,
            price,
            products (
              name
            )
          )
        `)
        .in('status', ['pending', 'confirmed', 'preparing'])
        .order('created_at', { ascending: false });

      console.log('📦 Raw orders data:', data);
      console.log('❌ Orders query error:', error);

      if (error) throw error;

      // Filter out orders that already have assignments
      const { data: assignments } = await supabase
        .from('delivery_assignments')
        .select('order_id');

      console.log('🚚 Existing assignments:', assignments);

      const assignedOrderIds = assignments?.map(a => a.order_id) || [];
      const filteredOrders = data?.filter(order => !assignedOrderIds.includes(order.id)) || [];

      console.log('✅ Filtered unassigned orders:', filteredOrders);
      console.log('📊 Total unassigned orders count:', filteredOrders.length);

      setUnassignedOrders(filteredOrders);
    } catch (error) {
      console.error('❌ Error fetching unassigned orders:', error);
    }
  };

  const fetchAssignedOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_assignments')
        .select(`
          *,
          orders (
            *,
            users!orders_user_id_fkey (
              name,
              mobile_number
            ),
            order_items (
              quantity,
              price,
              products (
                name
              )
            )
          ),
          delivery_boys (
            *
          )
        `)
        .order('assigned_at', { ascending: false });

      if (error) throw error;
      setAssignedOrders(data || []);
    } catch (error) {
      console.error('Error fetching assigned orders:', error);
    }
  };

  const fetchDeliveryBoys = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_boys')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setDeliveryBoys(data || []);
    } catch (error) {
      console.error('Error fetching delivery boys:', error);
    }
  };

  const handleAssignOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedOrder || !formData.delivery_boy_id) {
      toast({
        title: "Error",
        description: "Please select a delivery boy",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('🚀 Starting order assignment:', {
        order_id: selectedOrder.id,
        delivery_boy_id: formData.delivery_boy_id,
        delivery_notes: formData.delivery_notes
      });

      const assignmentData = {
        order_id: selectedOrder.id,
        delivery_boy_id: formData.delivery_boy_id,
        delivery_notes: formData.delivery_notes,
        assigned_at: new Date().toISOString(),
      };

      console.log('📝 Assignment data to insert:', assignmentData);

      const { data: insertData, error: insertError } = await supabase
        .from('delivery_assignments')
        .insert([assignmentData])
        .select();

      if (insertError) {
        console.error('❌ Insert error:', insertError);
        throw insertError;
      }

      console.log('✅ Assignment inserted successfully:', insertData);

      // Only update estimated delivery time if provided (trigger handles status)
      if (formData.estimated_delivery_time) {
        console.log('⏰ Updating estimated delivery time...');
        const { error: updateError } = await supabase
          .from('orders')
          .update({ 
            estimated_delivery_time: formData.estimated_delivery_time
          })
          .eq('id', selectedOrder.id);

        if (updateError) {
          console.error('⚠️ Warning: Failed to update estimated delivery time:', updateError);
          // Don't throw here - assignment was successful
        } else {
          console.log('✅ Estimated delivery time updated');
        }
      }

      toast({
        title: "Success",
        description: "Order assigned successfully",
      });

      resetForm();
      setIsAssignDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('❌ Error assigning order:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to assign order",
        variant: "destructive",
      });
    }
  };

  const handleBulkAssign = async () => {
    if (selectedOrders.length === 0) {
      toast({
        title: "Error",
        description: "Please select orders to assign",
        variant: "destructive",
      });
      return;
    }

    if (!formData.delivery_boy_id) {
      toast({
        title: "Error",
        description: "Please select a delivery boy",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('🚀 Starting bulk assignment for orders:', selectedOrders);
      
      const assignments = selectedOrders.map(orderId => ({
        order_id: orderId,
        delivery_boy_id: formData.delivery_boy_id,
        delivery_notes: formData.delivery_notes,
        assigned_at: new Date().toISOString(),
      }));

      console.log('📝 Assignment data:', assignments);

      const { data: assignmentData, error: assignmentError } = await supabase
        .from('delivery_assignments')
        .insert(assignments)
        .select();

      if (assignmentError) {
        console.error('❌ Assignment error:', assignmentError);
        throw assignmentError;
      }

      console.log('✅ Assignments created successfully:', assignmentData);

      toast({
        title: "Success",
        description: `${selectedOrders.length} orders assigned successfully`,
      });

      setSelectedOrders([]);
      resetForm();
      setIsAssignDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('❌ Error in bulk assignment:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to assign orders",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      delivery_boy_id: '',
      delivery_notes: '',
      estimated_delivery_time: ''
    });
    setSelectedOrder(null);
  };

  const openAssignDialog = (order?: Order) => {
    if (order) {
      setSelectedOrder(order);
      setSelectedOrders([]);
    } else {
      setSelectedOrder(null);
    }
    resetForm();
    setIsAssignDialogOpen(true);
  };

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrders(prev => 
      prev.includes(orderId)
        ? prev.filter(id => id !== orderId)
        : [...prev, orderId]
    );
  };

  const getDeliveryBoyLoad = (deliveryBoyId: string) => {
    return assignedOrders.filter(assignment => 
      assignment.delivery_boy_id === deliveryBoyId &&
      !assignment.delivery_time // Not yet delivered
    ).length;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'out_for_delivery': return 'bg-orange-100 text-orange-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'delivery_failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const updateAssignmentStatus = async (assignmentId: string, field: 'pickup_time' | 'delivery_time') => {
    try {
      const updateData = {
        [field]: new Date().toISOString()
      };

      // Update the delivery assignment
      const { error: assignmentError } = await supabase
        .from('delivery_assignments')
        .update(updateData)
        .eq('id', assignmentId);

      if (assignmentError) throw assignmentError;

      // If marking as delivered, also update the order status
      if (field === 'delivery_time') {
        // First get the order_id from the assignment
        const { data: assignment, error: fetchError } = await supabase
          .from('delivery_assignments')
          .select('order_id')
          .eq('id', assignmentId)
          .single();

        if (fetchError) throw fetchError;

        // Update the order status to delivered
        const { error: orderError } = await supabase
          .from('orders')
          .update({ status: 'delivered' })
          .eq('id', assignment.order_id);

        if (orderError) throw orderError;
      }

      toast({
        title: "Success",
        description: `${field === 'pickup_time' ? 'Pickup' : 'Delivery'} time updated successfully`,
      });

      fetchData();
    } catch (error: any) {
      console.error('Error updating assignment:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update assignment",
        variant: "destructive",
      });
    }
  };

  // Update order status
  const updateOrderStatus = async (orderId: string, newStatus: 'pending' | 'confirmed' | 'preparing' | 'assigned' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'delivery_failed') => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Order status updated to ${newStatus.replace('_', ' ')}`,
      });

      fetchData();
    } catch (error: any) {
      console.error('Error updating order status:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update order status",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading delivery assignments...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Delivery Assignment System</h2>
      </div>

      {/* Assignment Actions */}
      <div className="flex gap-4">
        <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => openAssignDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Assign Orders
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {selectedOrder ? `Assign Order #${selectedOrder.id.substring(0, 8)}` : 'Bulk Assign Orders'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={selectedOrder ? handleAssignOrder : (e) => { e.preventDefault(); handleBulkAssign(); }} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="delivery_boy">Delivery Boy *</Label>
                <Select
                  value={formData.delivery_boy_id}
                  onValueChange={(value) => setFormData({ ...formData, delivery_boy_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select delivery boy" />
                  </SelectTrigger>
                  <SelectContent>
                    {deliveryBoys.map((boy) => {
                      const currentLoad = getDeliveryBoyLoad(boy.id);
                      const maxLoad = boy.max_orders_per_trip || 5;
                      return (
                        <SelectItem key={boy.id} value={boy.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{boy.name}</span>
                            <div className="flex items-center space-x-2 ml-2">
                              <Badge variant={currentLoad >= maxLoad ? "destructive" : "secondary"}>
                                {currentLoad}/{maxLoad}
                              </Badge>
                              {boy.rating && (
                                <div className="flex items-center">
                                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                  <span className="text-xs ml-1">{boy.rating.toFixed(1)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {!selectedOrder && (
                <div className="space-y-2">
                  <Label>Select Orders ({selectedOrders.length} selected)</Label>
                  <div className="max-h-40 overflow-y-auto space-y-2 border rounded p-2">
                    {unassignedOrders.map((order) => (
                      <div key={order.id} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={selectedOrders.includes(order.id)}
                          onChange={() => toggleOrderSelection(order.id)}
                          className="rounded"
                        />
                        <span className="text-sm">
                          Order #{order.id.substring(0, 8)} - {order.users.name} - ₹{order.total_price}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="estimated_time">Estimated Delivery Time</Label>
                <Input
                  id="estimated_time"
                  type="datetime-local"
                  value={formData.estimated_delivery_time}
                  onChange={(e) => setFormData({ ...formData, estimated_delivery_time: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Delivery Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.delivery_notes}
                  onChange={(e) => setFormData({ ...formData, delivery_notes: e.target.value })}
                  placeholder="Special instructions for delivery..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAssignDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {selectedOrder ? 'Assign Order' : `Assign ${selectedOrders.length} Orders`}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {selectedOrders.length > 0 && (
          <Button variant="outline" onClick={() => setSelectedOrders([])}>
            Clear Selection ({selectedOrders.length})
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Unassigned Orders */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="mr-2 h-5 w-5 text-orange-500" />
              Unassigned Orders ({unassignedOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {unassignedOrders.map((order) => (
                <div key={order.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={selectedOrders.includes(order.id)}
                        onChange={() => toggleOrderSelection(order.id)}
                        className="rounded"
                      />
                      <div>
                        <h4 className="font-semibold">Order #{order.id.substring(0, 8)}</h4>
                        <p className="text-sm text-muted-foreground">
                          {order.users.name} • {order.users.mobile_number}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">₹{order.total_price}</p>
                      <Badge className={getStatusColor(order.status)}>
                        {order.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="text-sm text-muted-foreground mb-3">
                    {order.order_items.map((item, idx) => (
                      <div key={idx}>
                        {item.products.name} × {item.quantity}
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(order.created_at), 'MMM dd, HH:mm')}
                    </span>
                    <div className="flex space-x-2">
                      {/* Status progression buttons */}
                      {order.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateOrderStatus(order.id, 'confirmed')}
                        >
                          Confirm
                        </Button>
                      )}
                      {order.status === 'confirmed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateOrderStatus(order.id, 'preparing')}
                        >
                          Start Preparing
                        </Button>
                      )}
                      {(order.status === 'preparing' || order.status === 'confirmed') && (
                        <Button
                          size="sm"
                          onClick={() => openAssignDialog(order)}
                        >
                          Assign
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {unassignedOrders.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No unassigned orders</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Assigned Orders */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="mr-2 h-5 w-5 text-green-500" />
              Assigned Orders ({assignedOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {assignedOrders.map((assignment) => (
                <div key={assignment.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-semibold">Order #{assignment.orders.id.substring(0, 8)}</h4>
                      <p className="text-sm text-muted-foreground">
                        {assignment.orders.users.name} • {assignment.orders.users.mobile_number}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">₹{assignment.orders.total_price}</p>
                      <Badge className={getStatusColor(assignment.orders.status)}>
                        {assignment.orders.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 mb-2">
                    <Truck className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{assignment.delivery_boys.name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({assignment.delivery_boys.vehicle_type})
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 mb-3">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      Assigned: {format(new Date(assignment.assigned_at), 'MMM dd, HH:mm')}
                    </span>
                  </div>

                  {assignment.delivery_notes && (
                    <p className="text-sm text-muted-foreground mb-3 italic">
                      "{assignment.delivery_notes}"
                    </p>
                  )}

                  <div className="flex space-x-2">
                    {/* Order status progression - show next step based on current status */}
                    {(assignment.orders.status === 'preparing' || assignment.orders.status === 'assigned') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateOrderStatus(assignment.orders.id, 'out_for_delivery')}
                      >
                        Mark Out for Delivery
                      </Button>
                    )}
                    
                    {/* Pickup/Delivery tracking */}
                    {!assignment.pickup_time && assignment.orders.status === 'out_for_delivery' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateAssignmentStatus(assignment.id, 'pickup_time')}
                      >
                        Mark Picked Up
                      </Button>
                    )}
                    
                    {assignment.pickup_time && !assignment.delivery_time && (
                      <Button
                        size="sm"
                        onClick={() => updateAssignmentStatus(assignment.id, 'delivery_time')}
                      >
                        Mark Delivered
                      </Button>
                    )}

                    {assignment.delivery_time && (
                      <Badge variant="outline" className="text-green-600">
                        Delivered ✓
                      </Badge>
                    )}
                  </div>
                </div>
              ))}

              {assignedOrders.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No assigned orders</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DeliveryAssignmentSystem;