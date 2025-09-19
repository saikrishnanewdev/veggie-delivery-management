import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from '@/context/EnhancedLocationContext';
import { useNavigate } from 'react-router-dom';

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
  pincode?: string | null;
  pincodes?: string[] | string | null;
  available?: boolean | null;
  category?: string | null;
}

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { userLocation, serviceArea, isInServiceArea, locationError } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
  }, [isInServiceArea, userLocation?.pincode]); // Refetch when location changes

  const fetchProducts = async () => {
    try {
      console.log('Fetching products...', { isInServiceArea, pincode: userLocation?.pincode });
      
      let query = supabase
        .from('products')
        .select('*')
        .order('name');

      // Case 1 & 2: Filter products based on user location
      if (isInServiceArea && userLocation?.pincode) {
        console.log(`Filtering products for pincode: ${userLocation.pincode}`);
        // Show products available for user's location
        query = query.or(`pincode.eq.${userLocation.pincode},pincodes.cs.{${userLocation.pincode}}`);
      } else {
        console.log('No location filtering - showing all products');
      }

      const { data, error } = await query;

      if (error) {
        console.error('Products fetch error:', error);
        throw error;
      }
      
      console.log('Fetched products:', data);
      setProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: Product) => {
    if (!user) {
      navigate('/auth');
      return;
    }

    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show all products but blur unavailable ones
  const allProducts = products;

  // Show simple no service message for unsupported areas
  if (!isInServiceArea) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary mb-2">Fresh Vegetables</h1>
          <p className="text-muted-foreground">
            Farm fresh vegetables delivered to your doorstep
          </p>
        </div>

        <div className="text-center py-12 border-2 border-dashed border-orange-200 rounded-lg bg-orange-50/50">
          <ShoppingCart className="h-12 w-12 mx-auto text-orange-500 mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-orange-800">Service Not Available</h3>
          <p className="text-orange-700 max-w-md mx-auto mb-4">
            {userLocation 
              ? `We don't deliver to ${userLocation.place || userLocation.pincode} yet.`
              : 'Please select your location to see available products.'
            }
          </p>
          <p className="text-sm text-orange-600">
            Use the location search in the header to select a serviceable area.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-primary">Fresh Vegetables</h1>
        <p className="text-muted-foreground mt-2">
          Farm fresh vegetables delivered to your doorstep
        </p>
        {userLocation && (
          <div className="flex items-center justify-center mt-3 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 mr-1" />
            Delivering to {userLocation.place} ({userLocation.pincode})
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {allProducts.map((product) => {
          const isAvailable = product.available !== false && product.stock > 0;
          
          return (
            <Card key={product.id} className={`overflow-hidden hover:shadow-lg transition-all duration-300 ${
              !isAvailable ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02]'
            }`}>
              <div className="aspect-square relative overflow-hidden">
                <img
                  src={product.image_url || '/placeholder.svg'}
                  alt={product.name}
                  className={`w-full h-full object-cover transition-all duration-300 ${
                    !isAvailable 
                      ? 'filter blur-[2px] grayscale brightness-75' 
                      : 'hover:scale-105'
                  }`}
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder.svg';
                  }}
                />
                {!isAvailable && (
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                    <div className="bg-red-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                      {product.stock === 0 ? 'Out of Stock' : 'Unavailable'}
                    </div>
                  </div>
                )}
              </div>
              
              <CardHeader className={!isAvailable ? 'filter blur-[1px]' : ''}>
                <CardTitle className="text-lg">{product.name}</CardTitle>
                <div className="flex items-center justify-between">
                  <span className={`text-2xl font-bold ${
                    isAvailable ? 'text-primary' : 'text-muted-foreground line-through'
                  }`}>
                    ₹{product.price}
                  </span>
                  <Badge variant={product.stock > 0 ? "default" : "destructive"}>
                    {product.category}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className={!isAvailable ? 'filter blur-[1px]' : ''}>
                <p className="text-sm text-muted-foreground mb-4">
                  In stock: {product.stock} units
                </p>
              </CardContent>
              
              <CardFooter>
                <Button 
                  onClick={() => handleAddToCart(product)}
                  className="w-full"
                  disabled={!isAvailable}
                  variant={!isAvailable ? "secondary" : "default"}
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  {!isAvailable 
                    ? (product.stock === 0 ? 'Out of Stock' : 'Unavailable')
                    : 'Add to Cart'
                  }
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {allProducts.filter(p => p.available !== false && p.stock > 0).length === 0 && !loading && (
        <div className="text-center py-12 border-2 border-dashed border-muted-foreground/25 rounded-lg">
          <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold mb-2">No products available</h3>
          <p className="text-muted-foreground">
            {isInServiceArea 
              ? "We're currently out of stock in your area. Check back soon!"
              : "Select your location to see available products."
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default Products;