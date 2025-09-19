// Notification integration hooks for automatic notifications
import { useEffect, useState } from 'react';
import { notificationService, NotificationData } from '@/lib/notificationService';
import { supabase } from '@/integrations/supabase/client';

export interface OrderNotificationData {
  orderId: string;
  userId: string;
  status: string;
  customerName?: string;
  customerPhone?: string;
  orderTotal?: number;
  orderItems?: string;
  address?: string;
  deliveryBoyName?: string;
  deliveryBoyPhone?: string;
  estimatedDeliveryTime?: string;
}

// Hook to automatically send notifications when order status changes
export function useOrderNotifications() {
  useEffect(() => {
    // Subscribe to order status changes
    const subscription = supabase
      .channel('order-notifications')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders'
        },
        async (payload) => {
          console.log('Order status changed:', payload);
          
          if (payload.new && payload.old) {
            const oldOrder = payload.old as any;
            const newOrder = payload.new as any;
            
            // Only send notification if status actually changed
            if (oldOrder.status !== newOrder.status) {
              await handleOrderStatusChange(newOrder);
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);
}

// Handle order status change and send appropriate notification
async function handleOrderStatusChange(order: any) {
  try {
    // Get additional order details
    const orderDetails = await getOrderDetails(order.id);
    if (!orderDetails) return;

    const notificationData: NotificationData = {
      userId: order.user_id,
      orderId: order.id,
      type: mapOrderStatusToNotificationType(order.status),
      customerName: orderDetails.customerName,
      customerPhone: orderDetails.customerPhone,
      orderTotal: order.total_price,
      orderItems: orderDetails.orderItems,
      address: order.address,
      deliveryBoyName: orderDetails.deliveryBoyName,
      deliveryBoyPhone: orderDetails.deliveryBoyPhone,
      estimatedDeliveryTime: orderDetails.estimatedDeliveryTime
    };

    // Send notification
    await notificationService.sendNotification(notificationData);
    
    console.log(`Notification sent for order ${order.id} - status: ${order.status}`);
  } catch (error) {
    console.error('Error handling order status change:', error);
  }
}

// Map order status to notification type
function mapOrderStatusToNotificationType(status: string): NotificationData['type'] {
  switch (status) {
    case 'confirmed':
      return 'order_confirmed';
    case 'assigned':
      return 'order_assigned';
    case 'out_for_delivery':
      return 'out_for_delivery';
    case 'delivered':
      return 'delivered';
    case 'delivery_failed':
      return 'delivery_failed';
    default:
      return 'order_confirmed';
  }
}

// Get detailed order information for notifications
async function getOrderDetails(orderId: string) {
  try {
    // Get order with user details
    const { data: orderData } = await supabase
      .from('orders')
      .select(`
        *,
        users!inner(name, email, phone),
        order_items!inner(
          quantity,
          products!inner(name, price)
        )
      `)
      .eq('id', orderId)
      .single();

    if (!orderData) return null;

    // Get delivery assignment if exists
    let assignment: any = null;
    try {
      const { data: assignmentData } = await supabase
        .from('delivery_assignments')
        .select('assigned_at, delivery_boy_id')
        .eq('order_id', orderId)
        .maybeSingle();
      
      if (assignmentData) {
        // Get delivery boy details separately
        const { data: deliveryBoyData } = await supabase
          .from('delivery_boys')
          .select('name, mobile_number')
          .eq('id', assignmentData.delivery_boy_id)
          .single();
        
        assignment = {
          assigned_at: assignmentData.assigned_at,
          delivery_boys: deliveryBoyData
        };
      }
    } catch (error) {
      console.error('Error fetching assignment:', error);
    }

    // Format order items
    const orderItems = orderData.order_items
      .map((item: any) => `${item.quantity}x ${item.products.name}`)
      .join(', ');

    // Calculate estimated delivery time
    let estimatedDeliveryTime: string | undefined;
    if (assignment?.assigned_at) {
      const assignedTime = new Date(assignment.assigned_at);
      assignedTime.setMinutes(assignedTime.getMinutes() + 45); // Default 45 minutes from assignment
      estimatedDeliveryTime = assignedTime.toLocaleString();
    } else if (orderData.status === 'confirmed') {
      const now = new Date();
      now.setMinutes(now.getMinutes() + 60); // Default 60 minutes for confirmed orders
      estimatedDeliveryTime = now.toLocaleString();
    }

    return {
      customerName: orderData.users.name,
      customerPhone: orderData.users.phone || orderData.mobile_number,
      orderItems,
      deliveryBoyName: assignment?.delivery_boys?.name,
      deliveryBoyPhone: assignment?.delivery_boys?.mobile_number,
      estimatedDeliveryTime: estimatedDeliveryTime 
        ? new Date(estimatedDeliveryTime).toLocaleString()
        : undefined
    };
  } catch (error) {
    console.error('Error getting order details:', error);
    return null;
  }
}

// Manual notification sending functions
export const notificationUtils = {
  // Send order confirmation
  async sendOrderConfirmation(orderData: OrderNotificationData) {
    const notificationData: NotificationData = {
      userId: orderData.userId,
      orderId: orderData.orderId,
      type: 'order_confirmed',
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      orderTotal: orderData.orderTotal,
      orderItems: orderData.orderItems,
      address: orderData.address
    };

    return await notificationService.sendNotification(notificationData);
  },

  // Send delivery assignment notification
  async sendDeliveryAssignment(orderData: OrderNotificationData) {
    const notificationData: NotificationData = {
      userId: orderData.userId,
      orderId: orderData.orderId,
      type: 'order_assigned',
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      orderTotal: orderData.orderTotal,
      orderItems: orderData.orderItems,
      address: orderData.address,
      deliveryBoyName: orderData.deliveryBoyName,
      deliveryBoyPhone: orderData.deliveryBoyPhone,
      estimatedDeliveryTime: orderData.estimatedDeliveryTime
    };

    return await notificationService.sendNotification(notificationData);
  },

  // Send out for delivery notification
  async sendOutForDelivery(orderData: OrderNotificationData) {
    const notificationData: NotificationData = {
      userId: orderData.userId,
      orderId: orderData.orderId,
      type: 'out_for_delivery',
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      deliveryBoyName: orderData.deliveryBoyName,
      deliveryBoyPhone: orderData.deliveryBoyPhone,
      estimatedDeliveryTime: orderData.estimatedDeliveryTime
    };

    return await notificationService.sendNotification(notificationData);
  },

  // Send delivery completion notification
  async sendDeliveryComplete(orderData: OrderNotificationData) {
    const notificationData: NotificationData = {
      userId: orderData.userId,
      orderId: orderData.orderId,
      type: 'delivered',
      customerName: orderData.customerName,
      orderTotal: orderData.orderTotal,
      deliveryBoyName: orderData.deliveryBoyName
    };

    return await notificationService.sendNotification(notificationData);
  },

  // Send delivery failed notification
  async sendDeliveryFailed(orderData: OrderNotificationData, reason: string) {
    const notificationData: NotificationData = {
      userId: orderData.userId,
      orderId: orderData.orderId,
      type: 'delivery_failed',
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      deliveryBoyName: orderData.deliveryBoyName,
      deliveryBoyPhone: orderData.deliveryBoyPhone,
      additionalInfo: reason
    };

    return await notificationService.sendNotification(notificationData);
  },

  // Send delivery delayed notification
  async sendDeliveryDelayed(orderData: OrderNotificationData, newETA: string, reason: string) {
    const notificationData: NotificationData = {
      userId: orderData.userId,
      orderId: orderData.orderId,
      type: 'delivery_delayed',
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      deliveryBoyName: orderData.deliveryBoyName,
      deliveryBoyPhone: orderData.deliveryBoyPhone,
      estimatedDeliveryTime: newETA,
      additionalInfo: reason
    };

    return await notificationService.sendNotification(notificationData);
  }
};

// Hook for notification preferences management
export function useNotificationPreferences(userId?: string) {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    loadPreferences();
  }, [userId]);

  const loadPreferences = async () => {
    try {
      const { data } = await supabase
        .from('user_notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (data) {
        setPreferences(data);
      } else {
        // Create default preferences
        const defaultPrefs = {
          user_id: userId,
          email_enabled: true,
          sms_enabled: false,
          push_enabled: true,
          order_updates: true,
          delivery_alerts: true,
          promotions: false
        };

        const { data: newPrefs } = await supabase
          .from('user_notification_preferences')
          .insert(defaultPrefs)
          .select()
          .single();

        setPreferences(newPrefs);
      }
    } catch (error) {
      console.error('Error loading notification preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePreferences = async (updates: Partial<any>) => {
    try {
      const { data } = await supabase
        .from('user_notification_preferences')
        .update(updates)
        .eq('user_id', userId)
        .select()
        .single();

      setPreferences(data);
      return true;
    } catch (error) {
      console.error('Error updating preferences:', error);
      return false;
    }
  };

  return {
    preferences,
    loading,
    updatePreferences,
    reload: loadPreferences
  };
}