import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Truck, Package, MapPin, Clock, User, CheckCircle } from 'lucide-react';

/**
 * Delivery Management Demo Component
 * Shows the key features and capabilities of the delivery system
 */
const DeliveryManagementDemo: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);

  const demoSteps = [
    {
      title: "Order Placement",
      description: "Customer places an order through the app",
      icon: <Package className="h-6 w-6" />,
      status: "pending",
      details: "Order #ORD-001: ₹250 - 3 items (Tomatoes, Onions, Carrots)",
      action: "Order received and confirmed"
    },
    {
      title: "Order Assignment",
      description: "Admin assigns order to available delivery boy",
      icon: <User className="h-6 w-6" />,
      status: "assigned",
      details: "Assigned to Ravi Kumar (Bike: AP39-1234)",
      action: "Delivery boy notified"
    },
    {
      title: "Pickup & Transit",
      description: "Delivery boy picks up and starts delivery",
      icon: <Truck className="h-6 w-6" />,
      status: "out_for_delivery",
      details: "En route to Madhapur - ETA: 25 minutes",
      action: "Live tracking active"
    },
    {
      title: "Delivery Complete",
      description: "Order successfully delivered to customer",
      icon: <CheckCircle className="h-6 w-6" />,
      status: "delivered",
      details: "Delivered at 2:45 PM - Customer satisfied",
      action: "Order completed"
    }
  ];

  const features = [
    {
      title: "Real-time Assignment",
      description: "Instantly assign orders to available delivery personnel",
      features: ["Bulk assignment", "Individual assignment", "Auto-assignment based on location"]
    },
    {
      title: "Live Tracking",
      description: "Track deliveries in real-time with GPS integration",
      features: ["Live location updates", "ETA calculations", "Route optimization"]
    },
    {
      title: "Analytics Dashboard",
      description: "Comprehensive insights into delivery performance",
      features: ["Revenue tracking", "Delivery success rates", "Performance metrics"]
    },
    {
      title: "Delivery Boy Management",
      description: "Complete management of delivery personnel",
      features: ["Profile management", "Performance tracking", "Vehicle information"]
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'out_for_delivery': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const nextStep = () => {
    if (currentStep < demoSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setCurrentStep(0);
    }
  };

  return (
    <div className="space-y-6">
      {/* Demo Workflow */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Delivery Workflow Demo
          </CardTitle>
          <CardDescription>
            Interactive demonstration of the complete delivery process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {demoSteps.map((step, index) => (
              <Card key={index} className={`transition-all ${index <= currentStep ? 'ring-2 ring-blue-500' : 'opacity-50'}`}>
                <CardContent className="p-4 text-center">
                  <div className={`mx-auto mb-2 p-2 rounded-full w-fit ${index <= currentStep ? 'bg-blue-100' : 'bg-gray-100'}`}>
                    {step.icon}
                  </div>
                  <h3 className="font-semibold mb-1">{step.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{step.description}</p>
                  <Badge className={getStatusColor(step.status)}>
                    {step.status.replace('_', ' ')}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Current Step Details */}
          <Card className="mb-4">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-2">
                {demoSteps[currentStep].icon}
                <h3 className="font-semibold text-lg">{demoSteps[currentStep].title}</h3>
                <Badge className={getStatusColor(demoSteps[currentStep].status)}>
                  {demoSteps[currentStep].status.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-gray-700 mb-2">{demoSteps[currentStep].details}</p>
              <p className="text-sm text-blue-600 font-medium">{demoSteps[currentStep].action}</p>
            </CardContent>
          </Card>

          <Button onClick={nextStep} className="w-full">
            {currentStep < demoSteps.length - 1 ? 'Next Step' : 'Restart Demo'}
          </Button>
        </CardContent>
      </Card>

      {/* Feature Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {features.map((feature, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="text-lg">{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {feature.features.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* System Stats Demo */}
      <Card>
        <CardHeader>
          <CardTitle>System Performance (Demo Data)</CardTitle>
          <CardDescription>Sample metrics from the delivery management system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">147</div>
              <div className="text-sm text-gray-600">Total Orders</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">142</div>
              <div className="text-sm text-gray-600">Delivered</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">3</div>
              <div className="text-sm text-gray-600">Active Delivery Boys</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">96.6%</div>
              <div className="text-sm text-gray-600">Success Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Navigation Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Navigation Guide
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p><strong>Assignments Tab:</strong> View and assign orders to delivery personnel</p>
            <p><strong>Delivery Boys Tab:</strong> Manage delivery personnel and their profiles</p>
            <p><strong>Analytics Tab:</strong> View comprehensive delivery performance metrics</p>
            <p><strong>Orders Tab:</strong> Monitor all orders and their current status</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeliveryManagementDemo;