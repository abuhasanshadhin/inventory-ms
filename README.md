# Inventory Management System

A full-stack inventory management system built with React frontend and NestJS backend.

## Features

- **Dashboard**: Overview of inventory statistics, low stock alerts, and recent items
- **Inventory Management**: CRUD operations for inventory items with search and filtering
- **Category Management**: Organize items into categories
- **Supplier Management**: Track suppliers and their contact information
- **Stock Monitoring**: Low stock alerts and reorder level tracking

## Tech Stack

### Backend
- NestJS (Node.js framework)
- TypeORM (ORM)
- SQLite (Database)
- Class Validator (Validation)
- Class Transformer (Serialization)

### Frontend
- React 18
- React Router v6
- Tailwind CSS
- Axios (HTTP client)
- React Icons
- React Toastify (Notifications)

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

### Running the Application

1. **Start the Backend Server**
   ```bash
   cd backend
   npm run start:dev
   ```
   The backend will start on http://localhost:3001

2. **Start the Frontend Development Server**
   ```bash
   cd frontend
   npm start
   ```
   The frontend will start on http://localhost:3000

## API Endpoints

### Inventory Items
- `GET /api/inventory` - Get all items (with optional search/filter params)
- `GET /api/inventory/stats` - Get inventory statistics
- `GET /api/inventory/low-stock` - Get low stock items
- `GET /api/inventory/:id` - Get single item
- `POST /api/inventory` - Create new item
- `PUT /api/inventory/:id` - Update item
- `DELETE /api/inventory/:id` - Delete item

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get single category
- `POST /api/categories` - Create new category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Suppliers
- `GET /api/suppliers` - Get all suppliers
- `GET /api/suppliers/:id` - Get single supplier
- `POST /api/suppliers` - Create new supplier
- `PUT /api/suppliers/:id` - Update supplier
- `DELETE /api/suppliers/:id` - Delete supplier

## Database

The application uses SQLite with TypeORM. The database file (`inventory.db`) will be automatically created when you first run the backend.

## Project Structure

```
my-nest-project/
├── backend/
│   ├── src/
│   │   ├── inventory/      # Inventory module
│   │   ├── category/       # Category module
│   │   ├── supplier/       # Supplier module
│   │   ├── app.module.ts   # Root module
│   │   └── main.ts         # Entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API services
│   │   ├── App.js          # Main app with routing
│   │   └── index.js        # Entry point
│   ├── package.json
│   └── tailwind.config.js
└── README.md
```
