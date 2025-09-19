// Notification service for delivery management system
import { supabase } from '@/integrations/supabase/client';

export interface NotificationData {
  userId: string;
  orderId: string;
  type: 'order_confirmed' | 'order_assigned' | 'out_for_delivery' | 'delivered' | 'delivery_failed' | 'delivery_delayed';
  deliveryBoyName?: string;
  deliveryBoyPhone?: string;
  estimatedDeliveryTime?: string;
  customerName?: string;
  customerPhone?: string;
  orderTotal?: number;
  orderItems?: string;
  address?: string;
  additionalInfo?: string;
}

export interface NotificationPreferences {
  email: boolean;
  sms: boolean;
  push: boolean;
  orderUpdates: boolean;
  deliveryAlerts: boolean;
  promotions: boolean;
}

export class NotificationService {
  private static instance: NotificationService;
  
  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // Send notification based on user preferences
  async sendNotification(data: NotificationData): Promise<boolean> {
    try {
      // Get user preferences
      const preferences = await this.getUserPreferences(data.userId);
      if (!preferences) return false;

      // Get user contact info
      const userInfo = await this.getUserContactInfo(data.userId);
      if (!userInfo) return false;

      let success = true;

      // Send email notification
      if (preferences.email && preferences.orderUpdates) {
        const emailSent = await this.sendEmailNotification(data, userInfo.email);
        success = success && emailSent;
      }

      // Send SMS notification
      if (preferences.sms && preferences.orderUpdates && userInfo.phone) {
        const smsSent = await this.sendSMSNotification(data, userInfo.phone);
        success = success && smsSent;
      }

      // Log notification
      await this.logNotification(data, success);

      return success;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  // Send email notification
  private async sendEmailNotification(data: NotificationData, email: string): Promise<boolean> {
    try {
      const emailContent = this.generateEmailContent(data);
      
      // In a real implementation, you would integrate with services like:
      // - SendGrid
      // - AWS SES
      // - Nodemailer
      // - Resend
      
      console.log('📧 Email Notification:', {
        to: email,
        subject: emailContent.subject,
        body: emailContent.body
      });

      // Simulate email sending (replace with actual email service)
      const response = await this.simulateEmailSend(email, emailContent);
      
      return response.success;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  }

  // Send SMS notification
  private async sendSMSNotification(data: NotificationData, phone: string): Promise<boolean> {
    try {
      const smsContent = this.generateSMSContent(data);
      
      // In a real implementation, you would integrate with services like:
      // - Twilio
      // - AWS SNS
      // - MSG91
      // - TextLocal
      
      console.log('📱 SMS Notification:', {
        to: phone,
        message: smsContent
      });

      // Simulate SMS sending (replace with actual SMS service)
      const response = await this.simulateSMSSend(phone, smsContent);
      
      return response.success;
    } catch (error) {
      console.error('Error sending SMS:', error);
      return false;
    }
  }

  // Generate email content based on notification type
  private generateEmailContent(data: NotificationData): { subject: string; body: string } {
    const baseUrl = window.location.origin;
    
    switch (data.type) {
      case 'order_confirmed':
        return {
          subject: `Order Confirmed - #${data.orderId.substring(0, 8)}`,
          body: `
            <h2>🎉 Your Order is Confirmed!</h2>
            <p>Thank you for your order with Nature's Cart!</p>
            <p><strong>Order ID:</strong> #${data.orderId.substring(0, 8)}</p>
            <p><strong>Total Amount:</strong> ₹${data.orderTotal?.toFixed(2)}</p>
            <p><strong>Items:</strong> ${data.orderItems}</p>
            <p><strong>Delivery Address:</strong> ${data.address}</p>
            <p>We'll notify you once your order is assigned to a delivery partner.</p>
            <p><a href="${baseUrl}/orders" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Your Order</a></p>
            <p>Thank you for choosing Nature's Cart!</p>
          `
        };

      case 'order_assigned':
        return {
          subject: `Delivery Partner Assigned - #${data.orderId.substring(0, 8)}`,
          body: `
            <h2>🚚 Delivery Partner Assigned!</h2>
            <p>Good news! Your order has been assigned to a delivery partner.</p>
            <p><strong>Order ID:</strong> #${data.orderId.substring(0, 8)}</p>
            <p><strong>Delivery Partner:</strong> ${data.deliveryBoyName}</p>
            <p><strong>Contact:</strong> ${data.deliveryBoyPhone}</p>
            <p><strong>Estimated Delivery:</strong> ${data.estimatedDeliveryTime}</p>
            <p>Your order will be picked up soon and delivered to your address.</p>
            <p><a href="${baseUrl}/orders" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Live Location</a></p>
          `
        };

      case 'out_for_delivery':
        return {
          subject: `Out for Delivery - #${data.orderId.substring(0, 8)}`,
          body: `
            <h2>🛵 Your Order is On the Way!</h2>
            <p>Great news! Your order is now out for delivery.</p>
            <p><strong>Order ID:</strong> #${data.orderId.substring(0, 8)}</p>
            <p><strong>Delivery Partner:</strong> ${data.deliveryBoyName}</p>
            <p><strong>Contact:</strong> ${data.deliveryBoyPhone}</p>
            <p><strong>Estimated Arrival:</strong> ${data.estimatedDeliveryTime}</p>
            <p>Track your delivery partner's live location and get real-time updates.</p>
            <p><a href="${baseUrl}/orders" style="background-color: #FF9800; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Live Location</a></p>
          `
        };

      case 'delivered':
        return {
          subject: `Order Delivered - #${data.orderId.substring(0, 8)}`,
          body: `
            <h2>✅ Order Delivered Successfully!</h2>
            <p>Your order has been delivered successfully!</p>
            <p><strong>Order ID:</strong> #${data.orderId.substring(0, 8)}</p>
            <p><strong>Delivered by:</strong> ${data.deliveryBoyName}</p>
            <p><strong>Total Amount:</strong> ₹${data.orderTotal?.toFixed(2)}</p>
            <p>We hope you enjoy your fresh produce from Nature's Cart!</p>
            <p>Please rate your delivery experience to help us improve our service.</p>
            <p><a href="${baseUrl}/orders" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Rate Your Experience</a></p>
            <p>Thank you for choosing Nature's Cart!</p>
          `
        };

      case 'delivery_failed':
        return {
          subject: `Delivery Attempt Failed - #${data.orderId.substring(0, 8)}`,
          body: `
            <h2>⚠️ Delivery Attempt Failed</h2>
            <p>We attempted to deliver your order but were unable to complete the delivery.</p>
            <p><strong>Order ID:</strong> #${data.orderId.substring(0, 8)}</p>
            <p><strong>Reason:</strong> ${data.additionalInfo}</p>
            <p><strong>Delivery Partner:</strong> ${data.deliveryBoyName}</p>
            <p><strong>Contact:</strong> ${data.deliveryBoyPhone}</p>
            <p>Please contact our delivery partner or customer support to reschedule your delivery.</p>
            <p><a href="${baseUrl}/orders" style="background-color: #f44336; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reschedule Delivery</a></p>
          `
        };

      case 'delivery_delayed':
        return {
          subject: `Delivery Delayed - #${data.orderId.substring(0, 8)}`,
          body: `
            <h2>⏰ Delivery Delayed</h2>
            <p>We're sorry to inform you that your delivery has been delayed.</p>
            <p><strong>Order ID:</strong> #${data.orderId.substring(0, 8)}</p>
            <p><strong>New Estimated Time:</strong> ${data.estimatedDeliveryTime}</p>
            <p><strong>Reason:</strong> ${data.additionalInfo}</p>
            <p>We apologize for the inconvenience and appreciate your patience.</p>
            <p><a href="${baseUrl}/orders" style="background-color: #FF9800; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Your Order</a></p>
          `
        };

      default:
        return {
          subject: `Order Update - #${data.orderId.substring(0, 8)}`,
          body: `<p>Your order #${data.orderId.substring(0, 8)} has been updated.</p>`
        };
    }
  }

  // Generate SMS content based on notification type
  private generateSMSContent(data: NotificationData): string {
    switch (data.type) {
      case 'order_confirmed':
        return `🎉 Order Confirmed! #${data.orderId.substring(0, 8)} - ₹${data.orderTotal?.toFixed(2)}. We'll notify you when assigned to delivery partner. Track: ${window.location.origin}/orders`;

      case 'order_assigned':
        return `🚚 Delivery partner assigned! Order #${data.orderId.substring(0, 8)}. Partner: ${data.deliveryBoyName} (${data.deliveryBoyPhone}). ETA: ${data.estimatedDeliveryTime}`;

      case 'out_for_delivery':
        return `🛵 Order #${data.orderId.substring(0, 8)} is out for delivery! Track live location: ${window.location.origin}/orders. ETA: ${data.estimatedDeliveryTime}`;

      case 'delivered':
        return `✅ Order #${data.orderId.substring(0, 8)} delivered successfully! Thank you for choosing Nature's Cart. Rate your experience: ${window.location.origin}/orders`;

      case 'delivery_failed':
        return `⚠️ Delivery failed for order #${data.orderId.substring(0, 8)}. Contact ${data.deliveryBoyPhone} to reschedule. Support: ${window.location.origin}/orders`;

      case 'delivery_delayed':
        return `⏰ Order #${data.orderId.substring(0, 8)} delayed. New ETA: ${data.estimatedDeliveryTime}. Sorry for inconvenience. Track: ${window.location.origin}/orders`;

      default:
        return `Order #${data.orderId.substring(0, 8)} updated. Check details: ${window.location.origin}/orders`;
    }
  }

  // Get user notification preferences
  private async getUserPreferences(userId: string): Promise<NotificationPreferences | null> {
    try {
      // First check if user has custom preferences
      const { data: customPrefs } = await supabase
        .from('user_notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (customPrefs) {
        return {
          email: customPrefs.email_enabled,
          sms: customPrefs.sms_enabled,
          push: customPrefs.push_enabled,
          orderUpdates: customPrefs.order_updates,
          deliveryAlerts: customPrefs.delivery_alerts,
          promotions: customPrefs.promotions
        };
      }

      // Return default preferences if no custom settings
      return {
        email: true,
        sms: true,
        push: true,
        orderUpdates: true,
        deliveryAlerts: true,
        promotions: false
      };
    } catch (error) {
      console.error('Error getting user preferences:', error);
      // Return default preferences on error
      return {
        email: true,
        sms: false, // Default SMS to false for safety
        push: true,
        orderUpdates: true,
        deliveryAlerts: true,
        promotions: false
      };
    }
  }

  // Get user contact information
  private async getUserContactInfo(userId: string): Promise<{ email: string; phone?: string } | null> {
    try {
      const { data: user } = await supabase
        .from('users')
        .select('email')
        .eq('id', userId)
        .single();

      if (!user) return null;

      // Try to get phone from orders table
      const { data: orderData } = await supabase
        .from('orders')
        .select('mobile_number')
        .eq('user_id', userId)
        .not('mobile_number', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      return {
        email: user.email,
        phone: orderData?.mobile_number || undefined
      };
    } catch (error) {
      console.error('Error getting user contact info:', error);
      return null;
    }
  }

  // Log notification for tracking
  private async logNotification(data: NotificationData, success: boolean): Promise<void> {
    try {
      await supabase
        .from('notification_logs')
        .insert({
          user_id: data.userId,
          order_id: data.orderId,
          type: data.type,
          success: success,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Error logging notification:', error);
    }
  }

  // Simulate email sending (replace with actual email service)
  private async simulateEmailSend(email: string, content: { subject: string; body: string }): Promise<{ success: boolean }> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simulate 95% success rate
        const success = Math.random() > 0.05;
        resolve({ success });
      }, 1000);
    });
  }

  // Simulate SMS sending (replace with actual SMS service)
  private async simulateSMSSend(phone: string, message: string): Promise<{ success: boolean }> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simulate 90% success rate
        const success = Math.random() > 0.1;
        resolve({ success });
      }, 800);
    });
  }

  // Send bulk notifications for delivery boys
  async notifyDeliveryBoy(assignmentId: string, type: 'new_assignment' | 'order_cancelled', additionalInfo?: string): Promise<boolean> {
    try {
      // Get assignment and delivery boy info
      const { data: assignment } = await supabase
        .from('delivery_assignments')
        .select(`
          *,
          orders (id, total_price, address),
          delivery_boys (name, user_id)
        `)
        .eq('id', assignmentId)
        .single();

      if (!assignment) return false;

      const notificationData: NotificationData = {
        userId: assignment.delivery_boys.user_id,
        orderId: assignment.orders.id,
        type: type === 'new_assignment' ? 'order_assigned' : 'delivery_failed',
        additionalInfo
      };

      return await this.sendNotification(notificationData);
    } catch (error) {
      console.error('Error notifying delivery boy:', error);
      return false;
    }
  }

  // Get notification statistics
  async getNotificationStats(days: number = 7): Promise<{
    total: number;
    successful: number;
    failed: number;
    byType: Record<string, number>;
  }> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data } = await supabase
        .from('notification_logs')
        .select('type, success')
        .gte('created_at', startDate.toISOString());

      if (!data) return { total: 0, successful: 0, failed: 0, byType: {} };

      const stats = {
        total: data.length,
        successful: data.filter(n => n.success).length,
        failed: data.filter(n => !n.success).length,
        byType: data.reduce((acc, n) => {
          acc[n.type] = (acc[n.type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      };

      return stats;
    } catch (error) {
      console.error('Error getting notification stats:', error);
      return { total: 0, successful: 0, failed: 0, byType: {} };
    }
  }
}

// Export singleton instance
export const notificationService = NotificationService.getInstance();