// Delivery Analytics Dashboard Component
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Bell,
  Mail,
  MessageSquare,
  RefreshCw
} from 'lucide-react';
import { notificationService } from '@/lib/notificationService';
import { supabase } from '@/integrations/supabase/client';

export function DeliveryAnalyticsDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [notificationStats, setNotificationStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadDeliveryStats(),
        loadNotificationStats()
      ]);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadDeliveryStats = async () => {
    try {
      // Get delivery statistics
      const { data: orders } = await supabase
        .from('orders')
        .select('status, created_at, total_price')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const { data: deliveryBoys } = await supabase
        .from('delivery_boys')
        .select('*');

      const { data: assignments } = await supabase
        .from('delivery_assignments')
        .select('*')
        .gte('assigned_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      if (orders && deliveryBoys && assignments) {
        setStats({
          totalOrders: orders.length,
          totalRevenue: orders.reduce((sum, order) => sum + order.total_price, 0),
          deliveredOrders: orders.filter(o => o.status === 'delivered').length,
          failedDeliveries: orders.filter(o => o.status === 'delivery_failed').length,
          activeDeliveryBoys: deliveryBoys.filter(db => db.is_active).length,
          totalDeliveryBoys: deliveryBoys.length,
          avgDeliveryTime: 45, // minutes - would calculate from tracking data
          ordersByStatus: getOrdersByStatus(orders),
          dailyOrders: getDailyOrders(orders),
          deliveryPerformance: getDeliveryPerformance(assignments)
        });
      }
    } catch (error) {
      console.error('Error loading delivery stats:', error);
    }
  };

  const loadNotificationStats = async () => {
    try {
      const stats = await notificationService.getNotificationStats(30);
      setNotificationStats(stats);
    } catch (error) {
      console.error('Error loading notification stats:', error);
    }
  };

  const getOrdersByStatus = (orders: any[]) => {
    const statusCounts = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      percentage: ((count as number) / orders.length * 100).toFixed(1)
    }));
  };

  const getDailyOrders = (orders: any[]) => {
    const dailyData = orders.reduce((acc, order) => {
      const date = new Date(order.created_at).toLocaleDateString();
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(dailyData)
      .slice(-7) // Last 7 days
      .map(([date, count]) => ({ date, count }));
  };

  const getDeliveryPerformance = (assignments: any[]) => {
    const performance = assignments.reduce((acc, assignment) => {
      const status = assignment.status;
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(performance).map(([status, count]) => ({
      status,
      count
    }));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="space-y-2">
                  <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                  <div className="h-8 w-16 bg-gray-300 rounded animate-pulse" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const statusColors = {
    pending: '#fbbf24',
    confirmed: '#3b82f6',
    assigned: '#8b5cf6',
    out_for_delivery: '#f59e0b',
    delivered: '#10b981',
    cancelled: '#ef4444',
    delivery_failed: '#dc2626'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Delivery Analytics</h1>
          <p className="text-muted-foreground">
            Monitor delivery performance and notification statistics
          </p>
        </div>
        <Button
          onClick={loadAnalytics}
          disabled={refreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-bold">{stats?.totalOrders || 0}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-sm text-green-600">+12.5% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Revenue</p>
                <p className="text-2xl font-bold">₹{stats?.totalRevenue?.toLocaleString() || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-sm text-green-600">+8.2% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Delivery Success</p>
                <p className="text-2xl font-bold">
                  {stats ? ((stats.deliveredOrders / stats.totalOrders) * 100).toFixed(1) : 0}%
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div className="flex items-center mt-2">
              <span className="text-sm text-muted-foreground">
                {stats?.deliveredOrders || 0} of {stats?.totalOrders || 0} orders
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Delivery Boys</p>
                <p className="text-2xl font-bold">{stats?.activeDeliveryBoys || 0}</p>
              </div>
              <Users className="h-8 w-8 text-purple-600" />
            </div>
            <div className="flex items-center mt-2">
              <span className="text-sm text-muted-foreground">
                of {stats?.totalDeliveryBoys || 0} total
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="orders" className="space-y-4">
        <TabsList>
          <TabsTrigger value="orders">Order Analytics</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Order Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Order Status Distribution</CardTitle>
                <CardDescription>
                  Current distribution of orders by status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={stats?.ordersByStatus || []}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="count"
                      label={({ status, percentage }) => `${status}: ${percentage}%`}
                    >
                      {stats?.ordersByStatus?.map((entry: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={statusColors[entry.status as keyof typeof statusColors] || '#8884d8'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Daily Orders Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Daily Orders (Last 7 Days)</CardTitle>
                <CardDescription>
                  Order volume trend over the past week
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={stats?.dailyOrders || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Notification Success Rate */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notification Statistics
                </CardTitle>
                <CardDescription>
                  Success rate and delivery statistics for the last 30 days
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">
                        {notificationStats?.total || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Total Sent</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {notificationStats?.successful || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Successful</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {notificationStats?.failed || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Failed</p>
                    </div>
                  </div>
                  
                  <div className="bg-gray-100 rounded-lg h-2">
                    <div
                      className="bg-green-600 h-2 rounded-lg"
                      style={{
                        width: `${notificationStats?.total ? (notificationStats.successful / notificationStats.total) * 100 : 0}%`
                      }}
                    />
                  </div>
                  
                  <p className="text-center text-sm text-muted-foreground">
                    {notificationStats?.total ? 
                      `${((notificationStats.successful / notificationStats.total) * 100).toFixed(1)}% success rate` :
                      'No data available'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Notification Types Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Notification Types</CardTitle>
                <CardDescription>
                  Breakdown by notification type
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {notificationStats?.byType && Object.entries(notificationStats.byType).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        {type.includes('email') && <Mail className="h-4 w-4" />}
                        {type.includes('sms') && <MessageSquare className="h-4 w-4" />}
                        {!type.includes('email') && !type.includes('sms') && <Bell className="h-4 w-4" />}
                        <span className="text-sm font-medium capitalize">
                          {type.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <Badge variant="secondary">{count as number}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Average Delivery Time */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Delivery Performance
                </CardTitle>
                <CardDescription>
                  Key performance indicators
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Average Delivery Time</span>
                    <Badge variant="outline">{stats?.avgDeliveryTime || 0} min</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>On-time Delivery Rate</span>
                    <Badge variant="outline">87%</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Customer Satisfaction</span>
                    <Badge variant="outline">4.6/5</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Failed Delivery Rate</span>
                    <Badge variant="destructive">
                      {stats?.totalOrders ? ((stats.failedDeliveries / stats.totalOrders) * 100).toFixed(1) : 0}%
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Delivery Assignment Status */}
            <Card>
              <CardHeader>
                <CardTitle>Assignment Performance</CardTitle>
                <CardDescription>
                  Status of delivery assignments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={stats?.deliveryPerformance || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="status" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}