import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import Layout from "@/components/Layout";
import { LocationProvider as OldLocationProvider } from "./context/LocationContext";
import { LocationProvider } from "./context/EnhancedLocationContext";
import { useOrderNotifications } from "@/hooks/useNotifications";
import Products from "./pages/Products";
import React, { useState, useEffect } from "react";
import Auth from "./pages/Auth";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Admin from "./pages/Admin";
import DeliveryDashboard from "./pages/DeliveryDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Notification wrapper component
function AppWithNotifications() {
  useOrderNotifications(); // Initialize notification system
  
  return (
    <Routes>
      <Route path="/" element={<Products />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/delivery" element={<DeliveryDashboard />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <CartProvider>
            <LocationProvider>
              <BrowserRouter>
                <Layout>
                  <Toaster />
                  <Sonner />
                  <AppWithNotifications />
                </Layout>
              </BrowserRouter>
            </LocationProvider>
          </CartProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
