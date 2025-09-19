import { useEffect, useState } from 'react';
import Papa from 'papaparse';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ShoppingCart, Package, Users, DollarSign, Truck, Bell } from 'lucide-react';
import { Input } from '@/components/ui/input';
import DeliveryBoyManagement from '@/components/DeliveryBoyManagement';
import DeliveryAssignmentSystem from '@/components/DeliveryAssignmentSystem';
import DeliveryManagementDemo from '@/components/DeliveryManagementDemo';
import { NotificationSettings } from '@/components/NotificationSettings';
import { DeliveryAnalyticsDashboard } from '@/components/DeliveryAnalyticsDashboard';

interface AdminOrder {
  id: string;
  total_price: number;
  payment_method: string;
  status: string;
  created_at: string;
  users: {
    name: string;
    mobile_number: string;
  };
  order_items: {
    id: string;
    quantity: number;
    price: number;
    products: {
      name: string;
    };
  }[];
}

interface Stats {
  totalOrders: number;
  totalRevenue: number;
  totalUsers: number;
  totalProducts: number;
}

const Admin = () => {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Handle file input change for products CSV
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setCsvFile(e.target.files[0]);
    }
  };

  // Handle upload for products CSV
  const handleUpload = () => {
    if (!csvFile) return;
    setUploading(true);
    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results: Papa.ParseResult<any>) => {
        const products = results.data;
        let successCount = 0;
        let errorCount = 0;
        let debugErrors = [];
        for (const product of products) {
          const { name, price, image_url, stock, category, available, pincode, pincodes } = product;
          if (!name || !price) {
            errorCount++;
            debugErrors.push({ product, reason: 'Missing name or price' });
            continue;
          }
          let availableValue = true;
          if (available !== undefined) {
            if (typeof available === 'string') {
              const val = available.trim().toLowerCase();
              if (val === 'true' || val === '1') availableValue = true;
              else if (val === 'false' || val === '0') availableValue = false;
              else if (val === 'yes') availableValue = true;
              else if (val === 'no') availableValue = false;
              else if (val === 'y') availableValue = true;
              else if (val === 'n') availableValue = false;
              else if (val === 't') availableValue = true;
              else if (val === 'f') availableValue = false;
              else if (val === 'on') availableValue = true;
              else if (val === 'off') availableValue = false;
              else if (val === 'null' || val === '') availableValue = true;
              else if (val === 'false' || val === '0') availableValue = false;
              else if (val === 'true' || val === '1') availableValue = true;
              else availableValue = false;
            } else {
              availableValue = Boolean(available);
            }
          }
          
          // Handle multiple pincodes - support both single pincode and pincodes array
          let pincodesArray = [];
          if (pincodes) {
            // Clean up the pincodes string - remove extra quotes and split
            let cleanPincodes = String(pincodes);
            // Remove surrounding quotes if they exist
            cleanPincodes = cleanPincodes.replace(/^["']|["']$/g, '');
            // Split by comma and clean up each pincode - THIS IS THE KEY FIX
            pincodesArray = cleanPincodes.split(',')
              .map(p => p.trim().replace(/^["']|["']$/g, ''))
              .filter(p => p && p.length > 0);
          } else if (pincode) {
            // Fallback to single pincode for backward compatibility
            const cleanPincode = String(pincode).trim().replace(/^["']|["']$/g, '');
            if (cleanPincode) {
              // Check if single pincode field contains comma-separated values
              if (cleanPincode.includes(',')) {
                pincodesArray = cleanPincode.split(',')
                  .map(p => p.trim().replace(/^["']|["']$/g, ''))
                  .filter(p => p && p.length > 0);
              } else {
                pincodesArray = [cleanPincode];
              }
            }
          }
          
          const { error } = await supabase.from('products').upsert([
            {
              name: String(name),
              price: Number(price),
              image_url: image_url ? String(image_url) : null,
              stock: stock !== undefined ? Number(stock) : 0,
              category: category ? String(category) : 'per_kg',
              available: availableValue,
              pincode: pincode ? String(pincode) : null, // Keep for backward compatibility
              pincodes: pincodesArray.length > 0 ? pincodesArray : null, // This should be an array, not a string
            }
          ], { onConflict: 'name' });
          if (error) {
            errorCount++;
            debugErrors.push({ product, reason: error.message });
          } else {
            successCount++;
          }
        }
        setUploading(false);
        setCsvFile(null);
        toast({
          title: 'CSV Upload Complete',
          description: `${successCount} products uploaded, ${errorCount} errors. Check console for details.`,
          variant: errorCount > 0 ? 'destructive' : 'default',
        });
      },
      error: (err) => {
        setUploading(false);
        toast({
          title: 'CSV Parse Error',
          description: err.message,
          variant: 'destructive',
        });
      },
    });
  };
  // Service area upload state
  interface ServiceAreaRow {
    pincode: string;
    place: string;
  }
  const [serviceAreaFile, setServiceAreaFile] = useState<File | null>(null);
  const [serviceAreaRows, setServiceAreaRows] = useState<ServiceAreaRow[]>([]);
  const [serviceAreaUploadStatus, setServiceAreaUploadStatus] = useState<string | null>(null);
  const [serviceAreaUploading, setServiceAreaUploading] = useState(false);

  // Handle file input change for service areas
  const handleServiceAreaFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setServiceAreaFile(e.target.files[0]);
      setServiceAreaUploadStatus(null);
      // Parse CSV and preview
      Papa.parse(e.target.files[0], {
        header: true,
        skipEmptyLines: true,
        complete: (results: Papa.ParseResult<any>) => {
          const rows = (results.data as any[])
            .map(row => ({
              pincode: (row.pincode || '').trim(),
              place: (row.place || '').trim(),
            }))
            .filter(row => row.pincode && row.place);
          setServiceAreaRows(rows);
        }
      });
    }
  };

  // Upload parsed service area rows to Supabase
  const handleServiceAreaUpload = async () => {
    if (!serviceAreaRows.length) return;
    setServiceAreaUploading(true);
    setServiceAreaUploadStatus(null);
    // Remove all existing rows and insert new ones (replace all)
  // @ts-ignore
  const { error: delError } = await supabase.from('service_areas').delete().not('id', 'is', null);
    if (delError) {
      setServiceAreaUploadStatus('Failed to clear old service areas: ' + delError.message);
      setServiceAreaUploading(false);
      return;
    }
  // @ts-ignore
  const { error } = await supabase.from('service_areas').insert(serviceAreaRows);
    if (error) {
      setServiceAreaUploadStatus('Upload failed: ' + error.message);
    } else {
      setServiceAreaUploadStatus('Service areas uploaded successfully!');
      setServiceAreaFile(null);
      setServiceAreaRows([]);
    }
    setServiceAreaUploading(false);
  };
    // nothing (removed misplaced code)
  // Service Area Upload Section UI (add above the return)

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
    totalProducts: 0
  });
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (isAdmin) {
      fetchOrders();
      fetchStats();
    }
  }, [isAdmin]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          users (
            name,
            mobile_number
          ),
          order_items (
            id,
            quantity,
            price,
            products (
              name
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Fetch total orders and revenue
      const { data: orderStats } = await supabase
        .from('orders')
        .select('total_price')
        .neq('status', 'cancelled');

      // Fetch total users
      const { count: userCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      // Fetch total products
      const { count: productCount } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true });

      setStats({
        totalOrders: orderStats?.length || 0,
        totalRevenue: orderStats?.reduce((sum, order) => sum + order.total_price, 0) || 0,
        totalUsers: userCount || 0,
        totalProducts: productCount || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: 'pending' | 'confirmed' | 'preparing' | 'assigned' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'delivery_failed') => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(orders.map(order => 
        order.id === orderId 
          ? { ...order, status: newStatus }
          : order
      ));

      toast({
        title: "Order Updated",
        description: `Order status changed to ${newStatus}`
      });
    } catch (error) {
      console.error('Error updating order:', error);
      toast({
        title: "Error",
        description: "Failed to update order status",
        variant: "destructive"
      });
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'confirmed': return 'default';
      case 'delivered': return 'default';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  // Temporarily allow admin access for demo purposes
  // TODO: Re-enable admin authentication in production
  const isAdminAccessAllowed = true; // isAdmin || isDemoMode;
  
  if (!isAdminAccessAllowed) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Admin Access Required</h2>
        <p className="text-muted-foreground mb-4">
          You need admin privileges to access this page.
        </p>
        <Button 
          variant="outline"
          onClick={() => window.location.href = '/auth'}
        >
          👤 Sign In as Admin
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-primary">Admin Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-8 bg-muted rounded mb-2"></div>
                <div className="h-6 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold text-primary mb-8">Admin Dashboard</h1>
      
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="demo">Demo</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="delivery">Delivery Boys</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <ShoppingCart className="h-8 w-8 text-primary" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-muted-foreground">Total Orders</p>
                    <p className="text-2xl font-bold">{stats.totalOrders}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <DollarSign className="h-8 w-8 text-primary" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                    <p className="text-2xl font-bold">₹{stats.totalRevenue.toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-primary" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                    <p className="text-2xl font-bold">{stats.totalUsers}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Package className="h-8 w-8 text-primary" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-muted-foreground">Total Products</p>
                    <p className="text-2xl font-bold">{stats.totalProducts}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="demo" className="space-y-6">
          <DeliveryManagementDemo />
        </TabsContent>

        <TabsContent value="products" className="space-y-6">
          {/* Service Area Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Service Areas (Pincode & Place)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4">
                <Input type="file" accept=".csv" onChange={handleServiceAreaFileChange} />
                {serviceAreaRows.length > 0 && (
                  <div>
                    <div className="font-semibold mb-2">Preview ({serviceAreaRows.length} rows):</div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-xs border">
                        <thead>
                          <tr>
                            <th className="border px-2 py-1">Pincode</th>
                            <th className="border px-2 py-1">Place</th>
                          </tr>
                        </thead>
                        <tbody>
                          {serviceAreaRows.slice(0, 10).map((row, i) => (
                            <tr key={i}>
                              <td className="border px-2 py-1">{row.pincode}</td>
                              <td className="border px-2 py-1">{row.place}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {serviceAreaRows.length > 10 && (
                        <div className="text-xs text-muted-foreground mt-1">...and {serviceAreaRows.length - 10} more rows</div>
                      )}
                    </div>
                    <Button className="mt-4" onClick={handleServiceAreaUpload} disabled={serviceAreaUploading}>
                      {serviceAreaUploading ? 'Uploading...' : 'Upload Service Areas'}
                    </Button>
                  </div>
                )}
                {serviceAreaUploadStatus && (
                  <div className={`mt-2 text-sm ${serviceAreaUploadStatus.includes('success') ? 'text-green-600' : 'text-red-600'}`}>{serviceAreaUploadStatus}</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* CSV Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Products CSV</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4">
                <Input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  disabled={uploading}
                />
                <Button onClick={handleUpload} disabled={!csvFile || uploading}>
                  {uploading ? 'Uploading...' : 'Upload CSV'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold">
                          Order #{order.id.substring(0, 8)}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Customer: {order.users.name} ({order.users.mobile_number})
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(order.created_at), 'PPP')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg">₹{order.total_price.toFixed(2)}</p>
                        <p className="text-sm text-muted-foreground">
                          {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <h4 className="font-medium mb-2">Items:</h4>
                      {order.order_items.map((item, index) => (
                        <p key={item.id} className="text-sm text-muted-foreground">
                          {item.products.name} × {item.quantity} = ₹{(item.price * item.quantity).toFixed(2)}
                        </p>
                      ))}
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Badge variant={getStatusVariant(order.status)}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                      
                      <Select
                        value={order.status}
                        onValueChange={(newStatus) => updateOrderStatus(order.id, newStatus as any)}
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="confirmed">Confirmed</SelectItem>
                          <SelectItem value="preparing">Preparing</SelectItem>
                          <SelectItem value="assigned">Assigned</SelectItem>
                          <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                          <SelectItem value="delivery_failed">Delivery Failed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
                
                {orders.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No orders found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assignments" className="space-y-6">
          <DeliveryAssignmentSystem />
        </TabsContent>

        <TabsContent value="delivery" className="space-y-6">
          <DeliveryBoyManagement />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <DeliveryAnalyticsDashboard />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notification Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <NotificationSettings />
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
};

export default Admin;