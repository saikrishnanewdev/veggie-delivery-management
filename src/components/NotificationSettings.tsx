// Notification Settings Component
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Bell, Mail, MessageSquare, Smartphone, ShoppingCart, Truck, Gift, Settings, TestTube } from 'lucide-react';
import { useNotificationPreferences } from '@/hooks/useNotifications';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export function NotificationSettings() {
  const { user } = useAuth();
  const { preferences, loading, updatePreferences } = useNotificationPreferences(user?.id);
  const [saving, setSaving] = useState(false);

  const handleToggle = async (key: string, value: boolean) => {
    setSaving(true);
    try {
      const success = await updatePreferences({ [key]: value });
      if (success) {
        toast({
          title: "Settings Updated",
          description: "Your notification preferences have been saved.",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to update notification preferences.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while updating preferences.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notification Settings
          </CardTitle>
          <CardDescription>
            Manage how you receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
                  <div className="h-3 w-48 bg-gray-100 rounded animate-pulse" />
                </div>
                <div className="h-6 w-11 bg-gray-200 rounded-full animate-pulse" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!preferences) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notification Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Unable to load notification preferences.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Stats */}

      
      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Test System
          </TabsTrigger>
          <TabsTrigger value="preview" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Preview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <NotificationSettingsContent 
            preferences={preferences}
            saving={saving}
            handleToggle={handleToggle}
          />
        </TabsContent>

        <TabsContent value="test">

        </TabsContent>

        <TabsContent value="preview">
          <NotificationPreview />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Extract the settings content into a separate component
function NotificationSettingsContent({ preferences, saving, handleToggle }: any) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notification Settings
        </CardTitle>
        <CardDescription>
          Choose how you want to receive notifications about your orders and deliveries
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Delivery Methods */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Delivery Methods</h3>
          
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive detailed notifications via email
              </p>
            </div>
            <Switch
              checked={preferences.email_enabled}
              onCheckedChange={(checked) => handleToggle('email_enabled', checked)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                SMS Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Get instant updates via text messages
              </p>
            </div>
            <Switch
              checked={preferences.sms_enabled}
              onCheckedChange={(checked) => handleToggle('sms_enabled', checked)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                Push Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive push notifications in your browser
              </p>
            </div>
            <Switch
              checked={preferences.push_enabled}
              onCheckedChange={(checked) => handleToggle('push_enabled', checked)}
              disabled={saving}
            />
          </div>
        </div>

        <Separator />

        {/* Notification Types */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Notification Types</h3>
          
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4" />
                Order Updates
              </Label>
              <p className="text-sm text-muted-foreground">
                Get notified about order confirmation, preparation, and status changes
              </p>
            </div>
            <Switch
              checked={preferences.order_updates}
              onCheckedChange={(checked) => handleToggle('order_updates', checked)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="flex items-center gap-2">
                <Truck className="h-4 w-4" />
                Delivery Alerts
              </Label>
              <p className="text-sm text-muted-foreground">
                Real-time updates about your delivery partner and estimated arrival
              </p>
            </div>
            <Switch
              checked={preferences.delivery_alerts}
              onCheckedChange={(checked) => handleToggle('delivery_alerts', checked)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="flex items-center gap-2">
                <Gift className="h-4 w-4" />
                Promotions & Offers
              </Label>
              <p className="text-sm text-muted-foreground">
                Stay updated about special offers and promotional deals
              </p>
            </div>
            <Switch
              checked={preferences.promotions}
              onCheckedChange={(checked) => handleToggle('promotions', checked)}
              disabled={saving}
            />
          </div>
        </div>

        <Separator />

        {/* Quick Actions */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Quick Actions</h3>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                handleToggle('email_enabled', true);
                handleToggle('sms_enabled', true);
                handleToggle('push_enabled', true);
                handleToggle('order_updates', true);
                handleToggle('delivery_alerts', true);
              }}
              disabled={saving}
            >
              Enable All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                handleToggle('email_enabled', false);
                handleToggle('sms_enabled', false);
                handleToggle('push_enabled', false);
                handleToggle('order_updates', false);
                handleToggle('delivery_alerts', false);
                handleToggle('promotions', false);
              }}
              disabled={saving}
            >
              Disable All
            </Button>
          </div>
        </div>

        {/* Information */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">📱 About Notifications</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Order updates keep you informed about your purchase status</li>
            <li>• Delivery alerts help you track your order in real-time</li>
            <li>• You can always change these settings later</li>
            <li>• Critical notifications (like delivery failures) will always be sent</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

// Simple notification preview component
export function NotificationPreview() {
  const [selectedType, setSelectedType] = useState<'email' | 'sms'>('email');

  const sampleNotifications = {
    email: {
      subject: "Order Confirmed - #AB12345",
      preview: "🎉 Your Order is Confirmed!\n\nThank you for your order with Nature's Cart!\n\nOrder ID: #AB12345\nTotal Amount: ₹450.00\nItems: 2x Organic Tomatoes, 1x Fresh Spinach\nDelivery Address: 123 Main St, Your City\n\nWe'll notify you once your order is assigned to a delivery partner."
    },
    sms: {
      subject: "SMS Notification",
      preview: "🎉 Order Confirmed! #AB12345 - ₹450.00. We'll notify you when assigned to delivery partner. Track: natureview.com/orders"
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification Preview</CardTitle>
        <CardDescription>
          See how your notifications will look
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant={selectedType === 'email' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedType('email')}
          >
            <Mail className="h-4 w-4 mr-2" />
            Email
          </Button>
          <Button
            variant={selectedType === 'sms' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedType('sms')}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            SMS
          </Button>
        </div>

        <div className="border rounded-lg p-4 bg-gray-50">
          <div className="font-medium mb-2">
            {sampleNotifications[selectedType].subject}
          </div>
          <div className="text-sm text-gray-600 whitespace-pre-line">
            {sampleNotifications[selectedType].preview}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}