# 🥬 Veggie Van Delivery Management System

A comprehensive delivery management system built with React, TypeScript, and Supabase for managing vegetable delivery operations.

## 🚀 Features

### 📊 Admin Dashboard
- **Complete Order Workflow**: pending → confirmed → preparing → assigned → out_for_delivery → delivered
- **Delivery Assignment System** with bulk assignment capabilities
- **Real-time Order Tracking** and status updates
- **Analytics Dashboard** with delivery performance metrics
- **Delivery Boy Management** with vehicle tracking
- **Notification System** for order updates

### 📱 Delivery Boy Interface
- **Mobile-optimized interface** for field operations
- **Personal assignment dashboard** showing only assigned orders
- **Pickup and delivery confirmation** with location tracking
- **Customer contact integration** (direct calling)
- **Navigation integration** (Google Maps)
- **Real-time status updates** and delivery notes

### 🔐 Role-Based Access
- **Admin Interface**: Full order management and analytics
- **Delivery Boy Interface**: Personal assignments and field operations
- **Secure role-based routing** and access control

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui
- **Backend**: Supabase (PostgreSQL, Real-time subscriptions)
- **State Management**: React Context API
- **Routing**: React Router v6
- **Build Tool**: Vite
- **Location Services**: Geolocation API, Google Maps integration

## 📦 Installation

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd veggie-delivery-management

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

## 🚀 Quick Start

1. **Access Admin Dashboard**: Navigate to `/admin`
2. **Manage Orders**: Use the Assignments tab to manage order workflow
3. **Assign Delivery Boys**: Bulk assign orders to delivery personnel
4. **Track Deliveries**: Monitor real-time order progress
5. **View Analytics**: Check delivery performance and metrics

## 📱 Mobile Delivery Interface

Delivery boys can access their dedicated interface to:
- View assigned orders
- Mark orders as picked up
- Confirm deliveries
- Navigate to customer locations
- Contact customers directly

## 🗄️ Database Schema

The system uses the following main tables:
- `orders` - Customer orders and status
- `delivery_assignments` - Order-to-delivery-boy assignments
- `delivery_boys` - Delivery personnel information
- `notification_logs` - System notifications tracking
- `user_notification_preferences` - User notification settings

## 🔧 Configuration

### Order Status Flow
```
pending → confirmed → preparing → assigned → out_for_delivery → delivered
```

### Notification Types
- Order confirmations
- Assignment notifications
- Delivery updates
- Status changes
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/1dda9f06-f3b9-4f5f-bd6a-650c6629c753) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
