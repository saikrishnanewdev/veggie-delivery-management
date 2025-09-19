import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Tables } from '@/integrations/supabase/types';
import { Bike, Star, MapPin, Phone, Mail, Edit, Trash2, Plus } from 'lucide-react';

type DeliveryBoy = Tables<'delivery_boys'>;

interface DeliveryBoyFormData {
  name: string;
  mobile_number: string;
  vehicle_type: string;
  vehicle_number: string;
  max_orders_per_trip: number;
}

const DeliveryBoyManagement = () => {
  const [deliveryBoys, setDeliveryBoys] = useState<DeliveryBoy[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBoy, setEditingBoy] = useState<DeliveryBoy | null>(null);
  const [formData, setFormData] = useState<DeliveryBoyFormData>({
    name: '',
    mobile_number: '',
    vehicle_type: 'bike',
    vehicle_number: '',
    max_orders_per_trip: 5
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchDeliveryBoys();
  }, []);

  const fetchDeliveryBoys = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_boys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDeliveryBoys(data || []);
    } catch (error) {
      console.error('Error fetching delivery boys:', error);
      toast({
        title: "Error",
        description: "Failed to fetch delivery boys",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingBoy) {
        // Update existing delivery boy
        const { error } = await supabase
          .from('delivery_boys')
          .update(formData)
          .eq('id', editingBoy.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Delivery boy updated successfully",
        });
      } else {
        // Create new delivery boy
        const { error } = await supabase
          .from('delivery_boys')
          .insert([formData]);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Delivery boy added successfully",
        });
      }

      resetForm();
      setIsDialogOpen(false);
      fetchDeliveryBoys();
    } catch (error: any) {
      console.error('Error saving delivery boy:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save delivery boy",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      mobile_number: '',
      vehicle_type: 'bike',
      vehicle_number: '',
      max_orders_per_trip: 5
    });
    setEditingBoy(null);
  };

  const handleEdit = (boy: DeliveryBoy) => {
    setEditingBoy(boy);
    setFormData({
      name: boy.name,
      mobile_number: boy.mobile_number,
      vehicle_type: boy.vehicle_type || 'bike',
      vehicle_number: boy.vehicle_number || '',
      max_orders_per_trip: boy.max_orders_per_trip || 5
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this delivery boy?')) return;

    try {
      const { error } = await supabase
        .from('delivery_boys')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Delivery boy deleted successfully",
      });

      fetchDeliveryBoys();
    } catch (error: any) {
      console.error('Error deleting delivery boy:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete delivery boy",
        variant: "destructive",
      });
    }
  };

  const toggleStatus = async (id: string, currentStatus: boolean | null) => {
    try {
      const { error } = await supabase
        .from('delivery_boys')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Delivery boy ${!currentStatus ? 'activated' : 'deactivated'} successfully`,
      });

      fetchDeliveryBoys();
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    }
  };

  const getVehicleIcon = (vehicleType: string | null) => {
    switch (vehicleType) {
      case 'bike':
        return '🏍️';
      case 'auto':
        return '🛺';
      case 'cycle':
        return '🚲';
      case 'van':
        return '🚐';
      default:
        return '🚗';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading delivery boys...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Delivery Boy Management</h2>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add Delivery Boy
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingBoy ? 'Edit Delivery Boy' : 'Add New Delivery Boy'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile Number *</Label>
                <Input
                  id="mobile"
                  value={formData.mobile_number}
                  onChange={(e) => setFormData({ ...formData, mobile_number: e.target.value })}
                  placeholder="+91-9876543210"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="vehicle_type">Vehicle Type *</Label>
                <Select
                  value={formData.vehicle_type}
                  onValueChange={(value) => setFormData({ ...formData, vehicle_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bike">Bike 🏍️</SelectItem>
                    <SelectItem value="auto">Auto 🛺</SelectItem>
                    <SelectItem value="cycle">Cycle 🚲</SelectItem>
                    <SelectItem value="van">Van 🚐</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="vehicle_number">Vehicle Number</Label>
                <Input
                  id="vehicle_number"
                  value={formData.vehicle_number}
                  onChange={(e) => setFormData({ ...formData, vehicle_number: e.target.value })}
                  placeholder="AP39-1234"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="max_orders">Max Orders Per Trip</Label>
                <Input
                  id="max_orders"
                  type="number"
                  min="1"
                  max="20"
                  value={formData.max_orders_per_trip}
                  onChange={(e) => setFormData({ ...formData, max_orders_per_trip: parseInt(e.target.value) || 5 })}
                />
              </div>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingBoy ? 'Update' : 'Add'} Delivery Boy
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {deliveryBoys.map((boy) => (
          <Card key={boy.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-2">
                  <div className="text-2xl">{getVehicleIcon(boy.vehicle_type)}</div>
                  <div>
                    <CardTitle className="text-lg">{boy.name}</CardTitle>
                    <div className="flex items-center space-x-2 mt-1">
                      <Badge variant={boy.is_active ? "default" : "secondary"}>
                        {boy.is_active ? "Active" : "Inactive"}
                      </Badge>
                      {boy.rating && (
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400 mr-1" />
                          {boy.rating.toFixed(1)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(boy)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(boy.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{boy.mobile_number}</span>
              </div>
              
              {boy.vehicle_number && (
                <div className="flex items-center space-x-2 text-sm">
                  <Bike className="h-4 w-4 text-muted-foreground" />
                  <span>{boy.vehicle_number}</span>
                </div>
              )}
              
              <div className="flex items-center space-x-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>Max {boy.max_orders_per_trip || 5} orders/trip</span>
              </div>
              
              <div className="text-sm text-muted-foreground">
                <strong>{boy.total_deliveries || 0}</strong> total deliveries
              </div>
              
              <div className="pt-2">
                <Button
                  variant={boy.is_active ? "destructive" : "default"}
                  size="sm"
                  className="w-full"
                  onClick={() => toggleStatus(boy.id, boy.is_active)}
                >
                  {boy.is_active ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {deliveryBoys.length === 0 && (
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-muted-foreground">
              <Bike className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No delivery boys found</p>
              <p className="text-sm">Click "Add Delivery Boy" to get started</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DeliveryBoyManagement;