import { DataSource } from "typeorm";
import * as bcrypt from "bcryptjs";
import { Category } from "./src/category/category.entity";
import { Supplier } from "./src/supplier/supplier.entity";
import { InventoryItem } from "./src/inventory/inventory.entity";
import { ItemVariation } from "./src/inventory/item-variation.entity";
import { InventoryBatch } from "./src/inventory/inventory-batch.entity";
import { User } from "./src/auth/user.entity";
import { Organization } from "./src/organization/organization.entity";
import { SubscriptionPlan } from "./src/organization/subscription-plan.entity";
import { OrganizationSubscription } from "./src/organization/organization-subscription.entity";
import { Customer } from "./src/customer/customer.entity";

const dataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USERNAME || "inventory",
  password: process.env.DB_PASSWORD || "inventory",
  database: process.env.DB_NAME || "inventory",
  entities: [__dirname + "/src/**/*.entity{.ts,.js}"],
  synchronize: true,
});

async function seed() {
  await dataSource.initialize();
  console.log("Database connected...");

  // Clear all data (order matters for foreign keys)
  await dataSource.query('DELETE FROM "item_variation"');
  await dataSource.query('DELETE FROM "inventory_batch"');
  await dataSource.query('DELETE FROM "inventory_item"');
  await dataSource.query('DELETE FROM "category"');
  await dataSource.query('DELETE FROM "supplier"');
  await dataSource.query('DELETE FROM "customer"');
  await dataSource.query('DELETE FROM "organization_subscription"');
  await dataSource.query('DELETE FROM "subscription_plan"');
  await dataSource.query('DELETE FROM "organization"');
  await dataSource.query('DELETE FROM "user"');

  // ===== Seed Subscription Plans =====
  const planRepo = dataSource.getRepository(SubscriptionPlan);
  const plans = await planRepo.save([
    {
      slug: "free",
      name: "Free",
      description: "Perfect for individuals and small businesses starting out",
      priceMonthly: 0,
      priceYearly: 0,
      maxUsers: 2,
      maxProducts: 100,
      hasPurchaseModule: true,
      hasSaleModule: true,
      hasAdvancedReports: false,
      hasApiAccess: false,
      sortOrder: 1,
    },
    {
      slug: "starter",
      name: "Starter",
      description: "For small teams with growing inventory needs",
      priceMonthly: 29.99,
      priceYearly: 299.99,
      maxUsers: 5,
      maxProducts: 500,
      hasPurchaseModule: true,
      hasSaleModule: true,
      hasAdvancedReports: true,
      hasApiAccess: false,
      sortOrder: 2,
    },
    {
      slug: "pro",
      name: "Professional",
      description: "For growing businesses with advanced needs",
      priceMonthly: 79.99,
      priceYearly: 799.99,
      maxUsers: 15,
      maxProducts: 5000,
      hasPurchaseModule: true,
      hasSaleModule: true,
      hasAdvancedReports: true,
      hasApiAccess: true,
      sortOrder: 3,
    },
    {
      slug: "enterprise",
      name: "Enterprise",
      description: "Unlimited everything for large organizations",
      priceMonthly: 199.99,
      priceYearly: 1999.99,
      maxUsers: 99999,
      maxProducts: 999999,
      hasPurchaseModule: true,
      hasSaleModule: true,
      hasAdvancedReports: true,
      hasApiAccess: true,
      sortOrder: 4,
    },
  ]);
  console.log(`Created ${plans.length} subscription plans`);

  // ===== Seed Demo Organization =====
  const orgRepo = dataSource.getRepository(Organization);
  const org = await orgRepo.save({
    slug: "demo-company",
    name: "Demo Company",
    address: "123 Main Street, Business City",
    phone: "+1-555-0100",
    email: "admin@democompany.com",
    timezone: "UTC",
    currency: "USD",
    planSlug: "pro",
    maxUsers: 15,
    maxProducts: 5000,
  });
  console.log("Created demo organization");

  // ===== Seed Admin User (super_admin) =====
  const userRepo = dataSource.getRepository(User);
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const adminUser = await userRepo.save({
    email: "admin@inventoryms.com",
    username: "admin",
    password: hashedPassword,
    fullName: "Platform Administrator",
    role: "org_admin",
    organizationId: org.id,
    isSuperAdmin: true,
  });
  console.log("Created admin user (admin@inventoryms.com / admin123)");

  // Create a regular user
  const hashedUserPassword = await bcrypt.hash("user123", 10);
  await userRepo.save({
    email: "john@democompany.com",
    username: "john",
    password: hashedUserPassword,
    fullName: "John Smith",
    role: "manager",
    organizationId: org.id,
  });
  await userRepo.save({
    email: "jane@democompany.com",
    username: "jane",
    password: hashedUserPassword,
    fullName: "Jane Doe",
    role: "staff",
    organizationId: org.id,
  });
  console.log("Created team members (john@democompany.com / user123)");

  // ===== Seed Categories =====
  const categoryRepo = dataSource.getRepository(Category);
  const categories = await categoryRepo.save([
    {
      name: "Electronics",
      description: "Electronic devices and components",
      organizationId: org.id,
    },
    {
      name: "Office Supplies",
      description: "Office stationery and supplies",
      organizationId: org.id,
    },
    {
      name: "Furniture",
      description: "Office and home furniture",
      organizationId: org.id,
    },
    {
      name: "Clothing",
      description: "Apparel and accessories",
      organizationId: org.id,
    },
    {
      name: "Food & Beverages",
      description: "Food items and drinks",
      organizationId: org.id,
    },
  ]);
  console.log(`Created ${categories.length} categories`);

  // ===== Seed Subcategories =====
  const subcategories = await categoryRepo.save([
    {
      name: "Computers & Laptops",
      description: "Desktop and laptop computers",
      parentId: categories[0].id,
      organizationId: org.id,
    },
    {
      name: "Peripherals",
      description: "Mice, keyboards, monitors",
      parentId: categories[0].id,
      organizationId: org.id,
    },
    {
      name: "Cables & Adapters",
      description: "Connectivity accessories",
      parentId: categories[0].id,
      organizationId: org.id,
    },
    {
      name: "Paper Products",
      description: "Printer paper, notebooks",
      parentId: categories[1].id,
      organizationId: org.id,
    },
    {
      name: "Writing Instruments",
      description: "Pens, pencils, markers",
      parentId: categories[1].id,
      organizationId: org.id,
    },
    {
      name: "Seating",
      description: "Chairs and stools",
      parentId: categories[2].id,
      organizationId: org.id,
    },
    {
      name: "Desks & Tables",
      description: "Office desks and tables",
      parentId: categories[2].id,
      organizationId: org.id,
    },
    {
      name: "Tops",
      description: "T-shirts, shirts, blouses",
      parentId: categories[3].id,
      organizationId: org.id,
    },
    {
      name: "Bottoms",
      description: "Jeans, trousers, shorts",
      parentId: categories[3].id,
      organizationId: org.id,
    },
    {
      name: "Snacks",
      description: "Packaged snack items",
      parentId: categories[4].id,
      organizationId: org.id,
    },
    {
      name: "Beverages",
      description: "Drinks and beverages",
      parentId: categories[4].id,
      organizationId: org.id,
    },
  ]);
  console.log(`Created ${subcategories.length} subcategories`);

  // ===== Seed Suppliers =====
  const supplierRepo = dataSource.getRepository(Supplier);
  const suppliers = await supplierRepo.save([
    {
      name: "TechCorp Solutions",
      contactPerson: "John Smith",
      email: "john@techcorp.com",
      phone: "+1-555-0101",
      address: "123 Tech Street, Silicon Valley, CA",
      organizationId: org.id,
    },
    {
      name: "Office World",
      contactPerson: "Jane Doe",
      email: "jane@officeworld.com",
      phone: "+1-555-0102",
      address: "456 Office Blvd, New York, NY",
      organizationId: org.id,
    },
    {
      name: "FurnishCo",
      contactPerson: "Bob Wilson",
      email: "bob@furnishco.com",
      phone: "+1-555-0103",
      address: "789 Furniture Ave, Chicago, IL",
      organizationId: org.id,
    },
    {
      name: "FashionHub",
      contactPerson: "Alice Brown",
      email: "alice@fashionhub.com",
      phone: "+1-555-0104",
      address: "321 Fashion Lane, Los Angeles, CA",
      organizationId: org.id,
    },
    {
      name: "FreshFoods Inc",
      contactPerson: "Charlie Davis",
      email: "charlie@freshfoods.com",
      phone: "+1-555-0105",
      address: "654 Fresh Road, Miami, FL",
      organizationId: org.id,
    },
  ]);
  console.log(`Created ${suppliers.length} suppliers`);

  // ===== Seed Customers =====
  const customerRepo = dataSource.getRepository(Customer);
  await customerRepo.save([
    { name: "Walk-in Customer", organizationId: org.id },
    {
      name: "Acme Corp",
      phone: "+1-555-1001",
      email: "orders@acme.com",
      organizationId: org.id,
      totalOrders: 5,
      totalPurchases: 2500,
    },
    {
      name: "TechStart Inc",
      phone: "+1-555-1002",
      email: "info@techstart.com",
      organizationId: org.id,
      totalOrders: 3,
      totalPurchases: 1800,
    },
  ]);
  console.log("Created customers");

  // ===== Seed Inventory Items =====
  const itemRepo = dataSource.getRepository(InventoryItem);
  await itemRepo.save([
    {
      name: "Laptop Computer",
      description: "High-performance laptop with 16GB RAM",
      sku: "ELEC-001",
      barcode: "1001234567890",
      price: 999.99,
      costPrice: 750,
      lastPurchasePrice: 750,
      quantity: 25,
      reorderLevel: 10,
      categoryId: categories[0].id,
      subcategoryId: subcategories[0].id,
      supplierId: suppliers[0].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Wireless Mouse",
      description: "Ergonomic wireless mouse",
      sku: "ELEC-002",
      barcode: "1002234567890",
      price: 29.99,
      costPrice: 18.5,
      lastPurchasePrice: 18.5,
      quantity: 150,
      reorderLevel: 30,
      categoryId: categories[0].id,
      subcategoryId: subcategories[1].id,
      supplierId: suppliers[0].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "USB-C Hub",
      description: "7-in-1 USB-C hub adapter",
      sku: "ELEC-003",
      barcode: "1003234567890",
      price: 49.99,
      costPrice: 32,
      lastPurchasePrice: 32,
      quantity: 5,
      reorderLevel: 15,
      categoryId: categories[0].id,
      subcategoryId: subcategories[2].id,
      supplierId: suppliers[0].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: 'Monitor 27"',
      description: "4K IPS display monitor",
      sku: "ELEC-004",
      barcode: "1004234567890",
      price: 399.99,
      costPrice: 280,
      lastPurchasePrice: 280,
      quantity: 12,
      reorderLevel: 8,
      categoryId: categories[0].id,
      subcategoryId: subcategories[1].id,
      supplierId: suppliers[0].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Printer Paper",
      description: "A4 white printer paper (500 sheets)",
      sku: "OFF-001",
      barcode: "2001234567890",
      price: 8.99,
      costPrice: 5.5,
      lastPurchasePrice: 5.5,
      quantity: 200,
      reorderLevel: 50,
      categoryId: categories[1].id,
      subcategoryId: subcategories[3].id,
      supplierId: suppliers[1].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Ballpoint Pens",
      description: "Pack of 12 ballpoint pens",
      sku: "OFF-002",
      barcode: "2002234567890",
      price: 5.99,
      costPrice: 3.2,
      lastPurchasePrice: 3.2,
      quantity: 3,
      reorderLevel: 20,
      categoryId: categories[1].id,
      subcategoryId: subcategories[4].id,
      supplierId: suppliers[1].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Sticky Notes",
      description: "Pack of 8 sticky note pads",
      sku: "OFF-003",
      barcode: "2003234567890",
      price: 6.49,
      costPrice: 3.8,
      lastPurchasePrice: 3.8,
      quantity: 75,
      reorderLevel: 25,
      categoryId: categories[1].id,
      subcategoryId: subcategories[3].id,
      supplierId: suppliers[1].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Desk Chair",
      description: "Ergonomic office chair with lumbar support",
      sku: "FURN-001",
      barcode: "3001234567890",
      price: 299.99,
      costPrice: 195,
      lastPurchasePrice: 195,
      quantity: 8,
      reorderLevel: 5,
      categoryId: categories[2].id,
      subcategoryId: subcategories[5].id,
      supplierId: suppliers[2].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Standing Desk",
      description: "Adjustable height standing desk",
      sku: "FURN-002",
      barcode: "3002234567890",
      price: 549.99,
      costPrice: 380,
      lastPurchasePrice: 380,
      quantity: 0,
      reorderLevel: 3,
      categoryId: categories[2].id,
      subcategoryId: subcategories[6].id,
      supplierId: suppliers[2].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Bookshelf",
      description: "5-tier wooden bookshelf",
      sku: "FURN-003",
      barcode: "3003234567890",
      price: 129.99,
      costPrice: 85,
      lastPurchasePrice: 85,
      quantity: 15,
      reorderLevel: 5,
      categoryId: categories[2].id,
      subcategoryId: subcategories[6].id,
      supplierId: suppliers[2].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "T-Shirt (White)",
      description: "Cotton crew neck t-shirt",
      sku: "CLTH-001",
      barcode: "4001234567890",
      price: 19.99,
      costPrice: 11,
      lastPurchasePrice: 11,
      quantity: 50,
      reorderLevel: 20,
      categoryId: categories[3].id,
      subcategoryId: subcategories[7].id,
      supplierId: suppliers[3].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Jeans (Blue)",
      description: "Classic fit denim jeans",
      sku: "CLTH-002",
      barcode: "4002234567890",
      price: 49.99,
      costPrice: 28,
      lastPurchasePrice: 28,
      quantity: 30,
      reorderLevel: 15,
      categoryId: categories[3].id,
      subcategoryId: subcategories[8].id,
      supplierId: suppliers[3].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Coffee Beans",
      description: "Premium arabica coffee beans (1kg)",
      sku: "FOOD-001",
      barcode: "5001234567890",
      price: 14.99,
      costPrice: 9.5,
      lastPurchasePrice: 9.5,
      quantity: 100,
      reorderLevel: 30,
      categoryId: categories[4].id,
      subcategoryId: subcategories[9].id,
      supplierId: suppliers[4].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Green Tea",
      description: "Organic green tea bags (100 pack)",
      sku: "FOOD-002",
      barcode: "5002234567890",
      price: 7.99,
      costPrice: 4.8,
      lastPurchasePrice: 4.8,
      quantity: 2,
      reorderLevel: 20,
      categoryId: categories[4].id,
      subcategoryId: subcategories[10].id,
      supplierId: suppliers[4].id,
      organizationId: org.id,
      status: "active",
    },
    {
      name: "Wireless Keyboard",
      description: "Bluetooth wireless keyboard",
      sku: "ELEC-005",
      barcode: "1005234567890",
      price: 59.99,
      costPrice: 38,
      lastPurchasePrice: 38,
      quantity: 40,
      reorderLevel: 15,
      categoryId: categories[0].id,
      subcategoryId: subcategories[1].id,
      supplierId: suppliers[0].id,
      organizationId: org.id,
      status: "inactive",
    },
  ]);
  console.log("Created 15 inventory items");

  console.log("\n===== Seed completed! =====");
  console.log("Super Admin: admin@inventoryms.com / admin123");
  console.log("Team Member: john@democompany.com / user123");
  console.log("Demo Org: Demo Company (pro plan)");
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
