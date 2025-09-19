import { useState, useEffect } from 'react';

import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { CreditCard, Truck } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from '@/context/EnhancedLocationContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { validateDeliveryAddress, validateCartForDeliveryLocation } from '@/lib/locationService';

const Checkout = () => {
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState('');
  const [digipin, setDigipin] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [errors, setErrors] = useState<{address?: string; digipin?: string; mobileNumber?: string}>({});
  const [addressValidation, setAddressValidation] = useState<{isValid: boolean, message?: string, locationInfo?: {pincode: string, place: string}}>({isValid: true});
  const { items, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const { userLocation, isInServiceArea } = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Validate delivery address and digipin when both are available
  useEffect(() => {
    const validateAddress = async () => {
      if (address.trim() && digipin.trim()) {
        const validation = await validateDeliveryAddress(address, digipin);
        setAddressValidation(validation);
        
        // If address is valid, also validate cart items for this location
        if (validation.isValid && validation.locationInfo) {
          const cartValidation = await validateCartForDeliveryLocation(
            items,
            validation.locationInfo.pincode,
            validation.locationInfo.place
          );
          
          if (!cartValidation.isValid) {
            setAddressValidation({
              isValid: false,
              message: cartValidation.message,
              locationInfo: validation.locationInfo
            });
          }
        }
      } else {
        setAddressValidation({isValid: true});
      }
    };
    
    validateAddress();
  }, [address, digipin, items]);

  // Real-time mobile number validation
  useEffect(() => {
    if (mobileNumber && errors.mobileNumber) {
      // Clear mobile number error if user fixes it
      if (/^[6-9][0-9]{9}$/.test(mobileNumber)) {
        setErrors(prev => ({ ...prev, mobileNumber: undefined }));
      }
    }
  }, [mobileNumber, errors.mobileNumber]);

  // Autofill Digipin using DIGIPIN API (GET /digipin/encode)
  useEffect(() => {
    if (!digipin) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(`https://digipin-1-mgy6.onrender.com/api/digipin/encode?latitude=${latitude}&longitude=${longitude}`);
            const data = await response.json();
            console.log('DIGIPIN API response:', data);
            const pin = data?.digipin;
            if (pin) setDigipin(pin);
            else console.warn('No digipin found in API response');
          } catch (err) {
            console.error('DIGIPIN API error:', err);
          }
        }, (geoErr) => {
          console.error('Geolocation error:', geoErr);
        });
      } else {
        console.warn('Geolocation not available in this browser');
      }
    }
  }, [digipin]);
  if (!user || items.length === 0) {
    console.log('Redirecting from checkout:', { user, items });
    navigate('/cart');
    return null;
  }

  const handlePlaceOrder = async () => {
    // Validate address first
    if (!addressValidation.isValid) {
      toast({
        title: "Address Validation Failed",
        description: addressValidation.message,
        variant: "destructive"
      });
      return;
    }

    if (!isInServiceArea) {
      toast({
        title: "Service Not Available",
        description: "We don't deliver to your current location. Please select a serviceable area.",
        variant: "destructive"
      });
      return;
    }

    // Validate fields
    const newErrors: typeof errors = {};
    if (!address.trim()) newErrors.address = 'Address is required';
    if (!digipin.trim()) newErrors.digipin = 'Digipin is required';
    
    // Mobile number validation
    if (!mobileNumber.trim()) {
      newErrors.mobileNumber = 'Mobile number is required';
    } else if (!/^[0-9]{10}$/.test(mobileNumber)) {
      newErrors.mobileNumber = 'Please enter a valid 10-digit mobile number';
    } else if (!mobileNumber.match(/^[6-9][0-9]{9}$/)) {
      newErrors.mobileNumber = 'Please enter a valid Indian mobile number (should start with 6, 7, 8, or 9)';
    }
    
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;
    setLoading(true);
    try {
      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          total_price: totalPrice,
          payment_method: paymentMethod,
          status: 'pending',
          address,
          digipin,
          mobile_number: mobileNumber
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.id,
        quantity: item.quantity,
        price: item.price
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Simulate online payment
      if (paymentMethod === 'online') {
        // In a real app, you would integrate with a payment gateway
        const paymentSuccess = Math.random() > 0.2; // 80% success rate for demo
        
        if (!paymentSuccess) {
          // Update order status to cancelled
          await supabase
            .from('orders')
            .update({ status: 'cancelled' })
            .eq('id', order.id);
          
          toast({
            title: "Payment Failed",
            description: "Your payment could not be processed. Please try again.",
            variant: "destructive"
          });
          setLoading(false);
          return;
        }
      }

      // Clear cart and redirect
      clearCart();
      toast({
        title: "Order Placed Successfully!",
        description: `Your order #${order.id.substring(0, 8)} has been placed.`
      });
      
      navigate('/orders');
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: "Error",
        description: "Failed to place order. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-primary mb-8">Checkout</h1>

      {/* Location Validation Alert */}
            {!addressValidation.isValid && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Delivery Address Issue:</strong> {addressValidation.message}
          </AlertDescription>
        </Alert>
      )}

      {!isInServiceArea && (
        <Alert className="mb-6 border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <strong>Service Not Available:</strong> We don't deliver to your current location. Please select a serviceable area from the header.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-6">
        {/* Address Fields */}
        <Card>
          <CardHeader>
            <CardTitle>Delivery Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block font-medium mb-1">Address <span className="text-red-500">*</span></label>
              <textarea
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring"
                rows={2}
                value={address}
                onChange={e => setAddress(e.target.value)}
                required
              />
              {errors.address && <div className="text-red-500 text-sm mt-1">{errors.address}</div>}
            </div>
            <div>
              <label className="block font-medium mb-1">Digipin <span className="text-red-500">*</span></label>
              <input
                type="text"
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring"
                value={digipin}
                onChange={e => setDigipin(e.target.value)}
                placeholder="Enter your 10-digit digipin"
                required
              />
              {errors.digipin && <div className="text-red-500 text-sm mt-1">{errors.digipin}</div>}
              <div className="text-sm text-gray-600 mt-1">
                <p>Don't know your Digipin? Get it from: <a href="https://dac.indiapost.gov.in/mydigipin/home" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline">India Post Digipin</a></p>
                <p className="text-xs mt-1">Your digipin will be used to validate delivery location and verify cart availability.</p>
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Mobile Number <span className="text-red-500">*</span></label>
              <input
                type="tel"
                className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring ${
                  errors.mobileNumber ? 'border-red-500 focus:ring-red-200' : 
                  mobileNumber.length === 10 && /^[6-9][0-9]{9}$/.test(mobileNumber) ? 'border-green-500 focus:ring-green-200' :
                  'focus:ring-blue-200'
                }`}
                value={mobileNumber}
                onChange={e => {
                  // Allow only numbers and limit to 10 digits
                  const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                  setMobileNumber(value);
                }}
                placeholder="Enter 10-digit mobile number"
                maxLength={10}
                pattern="[0-9]{10}"
                required
              />
              {errors.mobileNumber && <div className="text-red-500 text-sm mt-1">{errors.mobileNumber}</div>}
            </div>
          </CardContent>
        </Card>
        {/* Order Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>{item.name} × {item.quantity}</span>
                  <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
              <div className="border-t pt-3">
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total:</span>
                  <span>₹{totalPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={paymentMethod}
              onValueChange={(value) => setPaymentMethod(value as 'cod' | 'online')}
              className="space-y-4"
            >
              <div className="flex items-center space-x-3 p-4 border rounded-lg">
                <RadioGroupItem value="cod" id="cod" />
                <Label htmlFor="cod" className="flex-1 cursor-pointer">
                  <div className="flex items-center space-x-3">
                    <Truck className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Cash on Delivery</p>
                      <p className="text-sm text-muted-foreground">
                        Pay when your order arrives
                      </p>
                    </div>
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-3 p-4 border rounded-lg">
                <RadioGroupItem value="online" id="online" />
                <Label htmlFor="online" className="flex-1 cursor-pointer">
                  <div className="flex items-center space-x-3">
                    <CreditCard className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Online Payment</p>
                      <p className="text-sm text-muted-foreground">
                        Pay securely online (Demo)
                      </p>
                    </div>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Place Order */}
        <Card>
          <CardContent className="pt-6">
            <Button 
              onClick={handlePlaceOrder}
              disabled={loading || !addressValidation.isValid || !isInServiceArea}
              className="w-full"
              size="lg"
            >
              {loading 
                ? 'Placing Order...' 
                : !addressValidation.isValid 
                ? 'Address Validation Failed - Cannot Place Order'
                : !isInServiceArea
                ? 'Service Not Available'
                : `Place Order - ₹${totalPrice.toFixed(2)}`
              }
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Checkout;