/**
 * Deterministic mock dataset for the Inventory & Purchasing demo — items,
 * stock movements, purchase requests, and suppliers. Requesters are drawn from
 * the payroll workforce: one company, one people list.
 */
import { employeeById, employees } from "@/entities/payroll";
import type {
  GoodsReceipt,
  Item,
  PurchaseOrder,
  PurchaseOrderStatus,
  PurchaseRequest,
  ReorderSuggestion,
  StockMovement,
  StockTransfer,
  Supplier,
  SupplierQuote,
  TransferRoute,
  Warehouse,
  WarehouseSummary,
} from "./model";

/** Period aggregates are measured against this cutoff, not the wall clock. */
export const inventoryAsOf = "2026-07-13";
const CURRENT_MONTH = inventoryAsOf.slice(0, 7);

interface Requester {
  name: string;
  department: string;
}

function requesterFor(employeeId: string): Requester {
  const emp = employeeById(employeeId) ?? employees[0];
  return { name: emp.fullName, department: emp.department };
}

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------

export const suppliers: Supplier[] = [
  { id: "SUP-01", name: "Northwind Industrial Supply", contactPerson: "Ricardo Bernardo", contactNumber: "0917-812-4455", email: "sales@northwind-supply.com.ph" },
  { id: "SUP-02", name: "Pacific Office Solutions", contactPerson: "Lourdes Antonio", contactNumber: "0918-334-7712", email: "orders@pacificoffice.com.ph" },
  { id: "SUP-03", name: "MetroSteel Hardware", contactPerson: "Alfredo Guzman", contactNumber: "(02) 8721-9080", email: "info@metrosteel.com.ph" },
  { id: "SUP-04", name: "Summit Safety Gear Inc.", contactPerson: "Grace Villamor", contactNumber: "0920-556-1123", email: "grace@summitsafety.ph" },
  { id: "SUP-05", name: "Luzon Packaging Corp.", contactPerson: "Enrico Salazar", contactNumber: "0927-448-9021", email: "sales@luzonpack.com.ph" },
  { id: "SUP-06", name: "Cebu Electricals Trading", contactPerson: "Marilou Cadiz", contactNumber: "(032) 233-4410", email: "cebuelec@trading.com.ph" },
  { id: "SUP-07", name: "AutoParts Depot PH", contactPerson: "Dennis Quiambao", contactNumber: "0915-770-2288", email: "support@autopartsdepot.ph" },
  { id: "SUP-08", name: "Greenfield Janitorial Supply", contactPerson: "Teresita Ramirez", contactNumber: "0999-201-6634", email: "greenfield.js@gmail.com" },
];

export function supplierById(id: string): Supplier | undefined {
  return suppliers.find((s) => s.id === id);
}

// ---------------------------------------------------------------------------
// Items — several are intentionally at or below reorder level
// ---------------------------------------------------------------------------

export const items: Item[] = [
  { id: "ITM-01", sku: "RAW-STL-001", name: "Steel Sheet 4x8 (1.2mm)", category: "Raw Materials", uom: "sheet", quantity: 145, reorderLevel: 60, unitCost: 1850, warehouse: "Main Warehouse" },
  { id: "ITM-02", sku: "RAW-STL-002", name: "Steel Angle Bar 1in x 6m", category: "Raw Materials", uom: "pc", quantity: 38, reorderLevel: 50, unitCost: 620, warehouse: "Main Warehouse" },
  { id: "ITM-03", sku: "RAW-PLY-011", name: "Marine Plywood 3/4in", category: "Raw Materials", uom: "sheet", quantity: 72, reorderLevel: 40, unitCost: 1420, warehouse: "Main Warehouse" },
  { id: "ITM-04", sku: "CON-BLT-204", name: "Hex Bolt M12 x 60mm", category: "Consumables", uom: "box", quantity: 18, reorderLevel: 25, unitCost: 480, warehouse: "Main Warehouse" },
  { id: "ITM-05", sku: "CON-WLD-310", name: "Welding Rod 6013 (2.5mm)", category: "Consumables", uom: "kg", quantity: 210, reorderLevel: 80, unitCost: 185, warehouse: "Production Store" },
  { id: "ITM-06", sku: "CON-GRD-118", name: "Cutting Disc 4in", category: "Consumables", uom: "pc", quantity: 24, reorderLevel: 40, unitCost: 95, warehouse: "Production Store" },
  { id: "ITM-07", sku: "SAF-HLM-001", name: "Safety Helmet (ANSI)", category: "Safety", uom: "pc", quantity: 56, reorderLevel: 30, unitCost: 340, warehouse: "Main Warehouse" },
  { id: "ITM-08", sku: "SAF-GLV-014", name: "Leather Work Gloves", category: "Safety", uom: "pair", quantity: 12, reorderLevel: 40, unitCost: 165, warehouse: "Main Warehouse" },
  { id: "ITM-09", sku: "SAF-VST-022", name: "Reflective Safety Vest", category: "Safety", uom: "pc", quantity: 88, reorderLevel: 35, unitCost: 210, warehouse: "Branch Store — Cebu" },
  { id: "ITM-10", sku: "OFF-PPR-A4", name: "Bond Paper A4 (substance 20)", category: "Office Supplies", uom: "ream", quantity: 95, reorderLevel: 50, unitCost: 245, warehouse: "Head Office Store" },
  { id: "ITM-11", sku: "OFF-INK-BK1", name: "Printer Toner — Black", category: "Office Supplies", uom: "cartridge", quantity: 6, reorderLevel: 10, unitCost: 3200, warehouse: "Head Office Store" },
  { id: "ITM-12", sku: "OFF-FLD-330", name: "Expanding Folder (long)", category: "Office Supplies", uom: "pc", quantity: 140, reorderLevel: 60, unitCost: 38, warehouse: "Head Office Store" },
  { id: "ITM-13", sku: "PKG-BOX-M01", name: "Carton Box (medium)", category: "Packaging", uom: "pc", quantity: 310, reorderLevel: 150, unitCost: 42, warehouse: "Main Warehouse" },
  { id: "ITM-14", sku: "PKG-STW-005", name: "Stretch Wrap Film 500mm", category: "Packaging", uom: "roll", quantity: 22, reorderLevel: 30, unitCost: 480, warehouse: "Main Warehouse" },
  { id: "ITM-15", sku: "ELE-CBL-THH", name: "THHN Wire #12 (150m)", category: "Electrical", uom: "roll", quantity: 15, reorderLevel: 12, unitCost: 3850, warehouse: "Branch Store — Cebu" },
  { id: "ITM-16", sku: "ELE-BLB-LED", name: "LED Bulb 12W Daylight", category: "Electrical", uom: "pc", quantity: 64, reorderLevel: 40, unitCost: 155, warehouse: "Head Office Store" },
  { id: "ITM-17", sku: "SPA-OIL-15W", name: "Engine Oil 15W-40 (4L)", category: "Vehicle Spares", uom: "can", quantity: 9, reorderLevel: 20, unitCost: 1250, warehouse: "Motorpool Store" },
  { id: "ITM-18", sku: "SPA-FLT-OIL", name: "Oil Filter — Light Truck", category: "Vehicle Spares", uom: "pc", quantity: 27, reorderLevel: 15, unitCost: 520, warehouse: "Motorpool Store" },
];

export function itemById(id: string): Item | undefined {
  return items.find((i) => i.id === id);
}

export function itemLabel(id: string): string {
  const item = itemById(id);
  return item ? `${item.sku} — ${item.name}` : id;
}

export function isLowStock(item: Item): boolean {
  return item.quantity <= item.reorderLevel;
}

export function lowStockItems(): Item[] {
  return items.filter(isLowStock);
}

export function stockValue(): number {
  return items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
}

export function stockValueByCategory(): { category: string; value: number; items: number }[] {
  const map = new Map<string, { value: number; items: number }>();
  for (const i of items) {
    const entry = map.get(i.category) ?? { value: 0, items: 0 };
    entry.value += i.quantity * i.unitCost;
    entry.items += 1;
    map.set(i.category, entry);
  }
  return [...map.entries()]
    .map(([category, e]) => ({ category, ...e }))
    .sort((a, b) => b.value - a.value);
}

// ---------------------------------------------------------------------------
// Stock movements
// ---------------------------------------------------------------------------

export const movements: StockMovement[] = [
  { id: "MV-5001", itemId: "ITM-01", type: "in", quantity: 60, reason: "PO-2026-0142 receipt — MetroSteel Hardware", date: "2026-07-01" },
  { id: "MV-5002", itemId: "ITM-05", type: "in", quantity: 100, reason: "PO-2026-0143 receipt — Northwind Industrial Supply", date: "2026-07-01" },
  { id: "MV-5003", itemId: "ITM-13", type: "out", quantity: 80, reason: "Issued to Packing Line A", date: "2026-07-02" },
  { id: "MV-5004", itemId: "ITM-08", type: "out", quantity: 24, reason: "Issued to Production crew", date: "2026-07-02" },
  { id: "MV-5005", itemId: "ITM-10", type: "out", quantity: 15, reason: "Issued to Head Office admin", date: "2026-07-03" },
  { id: "MV-5006", itemId: "ITM-09", type: "transfer", quantity: 20, reason: "Main Warehouse → Branch Store — Cebu", date: "2026-07-03" },
  { id: "MV-5007", itemId: "ITM-06", type: "out", quantity: 30, reason: "Issued to Fabrication section", date: "2026-07-04" },
  { id: "MV-5008", itemId: "ITM-02", type: "out", quantity: 22, reason: "Issued to Project WHA — Warehouse Automation", date: "2026-07-04" },
  { id: "MV-5009", itemId: "ITM-11", type: "out", quantity: 3, reason: "Issued to Finance department", date: "2026-07-05" },
  { id: "MV-5010", itemId: "ITM-03", type: "in", quantity: 40, reason: "PO-2026-0145 receipt — MetroSteel Hardware", date: "2026-07-06" },
  { id: "MV-5011", itemId: "ITM-17", type: "out", quantity: 8, reason: "Issued to Motorpool — preventive maintenance", date: "2026-07-06" },
  { id: "MV-5012", itemId: "ITM-14", type: "out", quantity: 12, reason: "Issued to Shipping section", date: "2026-07-07" },
  { id: "MV-5013", itemId: "ITM-01", type: "adjustment", quantity: -3, reason: "Cycle count variance — damaged sheets", date: "2026-07-07" },
  { id: "MV-5014", itemId: "ITM-16", type: "in", quantity: 50, reason: "PO-2026-0147 receipt — Cebu Electricals Trading", date: "2026-07-08" },
  { id: "MV-5015", itemId: "ITM-15", type: "transfer", quantity: 6, reason: "Main Warehouse → Branch Store — Cebu", date: "2026-07-08" },
  { id: "MV-5016", itemId: "ITM-07", type: "in", quantity: 30, reason: "PO-2026-0148 receipt — Summit Safety Gear Inc.", date: "2026-07-09" },
  { id: "MV-5017", itemId: "ITM-12", type: "out", quantity: 25, reason: "Issued to HR — 201 file conversion", date: "2026-07-09" },
  { id: "MV-5018", itemId: "ITM-05", type: "adjustment", quantity: -5, reason: "Cycle count variance — moisture damage", date: "2026-07-10" },
  { id: "MV-5019", itemId: "ITM-18", type: "in", quantity: 20, reason: "PO-2026-0150 receipt — AutoParts Depot PH", date: "2026-07-11" },
  { id: "MV-5020", itemId: "ITM-04", type: "out", quantity: 9, reason: "Issued to Assembly section", date: "2026-07-12" },
];

export const movementsThisMonth: StockMovement[] = movements.filter((m) =>
  m.date.startsWith(CURRENT_MONTH),
);

export function movementTypeCounts(): Record<StockMovement["type"], number> {
  const counts: Record<StockMovement["type"], number> = {
    in: 0,
    out: 0,
    transfer: 0,
    adjustment: 0,
  };
  for (const m of movements) counts[m.type] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Purchase requests
// ---------------------------------------------------------------------------

function pr(
  id: string,
  employeeId: string,
  status: PurchaseRequest["status"],
  createdAt: string,
  lines: PurchaseRequest["lines"],
): PurchaseRequest {
  const { name, department } = requesterFor(employeeId);
  return { id, requester: name, department, status, createdAt, lines };
}

export const purchaseRequests: PurchaseRequest[] = [
  pr("PR-2026-021", "EMP-040", "pending", "2026-07-12", [
    { itemId: "ITM-08", quantity: 60 },
    { itemId: "ITM-04", quantity: 20 },
  ]),
  pr("PR-2026-020", "EMP-028", "pending", "2026-07-11", [
    { itemId: "ITM-06", quantity: 50 },
    { itemId: "ITM-05", quantity: 40 },
  ]),
  pr("PR-2026-019", "EMP-018", "pending", "2026-07-10", [
    { itemId: "ITM-11", quantity: 8 },
  ]),
  pr("PR-2026-018", "EMP-041", "pending", "2026-07-09", [
    { itemId: "ITM-14", quantity: 30 },
    { itemId: "ITM-13", quantity: 100 },
  ]),
  pr("PR-2026-017", "EMP-021", "approved", "2026-07-08", [
    { itemId: "ITM-02", quantity: 60 },
  ]),
  pr("PR-2026-016", "EMP-040", "approved", "2026-07-06", [
    { itemId: "ITM-17", quantity: 24 },
    { itemId: "ITM-18", quantity: 20 },
  ]),
  pr("PR-2026-015", "EMP-009", "approved", "2026-07-03", [
    { itemId: "ITM-10", quantity: 40 },
    { itemId: "ITM-12", quantity: 50 },
  ]),
  pr("PR-2026-014", "EMP-032", "approved", "2026-07-01", [
    { itemId: "ITM-07", quantity: 30 },
  ]),
  pr("PR-2026-013", "EMP-012", "rejected", "2026-06-29", [
    { itemId: "ITM-16", quantity: 200 },
  ]),
  pr("PR-2026-012", "EMP-004", "rejected", "2026-06-26", [
    { itemId: "ITM-11", quantity: 25 },
  ]),
];

export const pendingRequests: PurchaseRequest[] = purchaseRequests.filter(
  (r) => r.status === "pending",
);

export const approvedThisMonth: PurchaseRequest[] = purchaseRequests.filter(
  (r) => r.status === "approved" && r.createdAt.startsWith(CURRENT_MONTH),
);

export function requestTotal(request: PurchaseRequest): number {
  return request.lines.reduce(
    (sum, line) => sum + line.quantity * (itemById(line.itemId)?.unitCost ?? 0),
    0,
  );
}

export function requestStatusCounts(): Record<PurchaseRequest["status"], number> {
  const counts: Record<PurchaseRequest["status"], number> = {
    pending: 0,
    approved: 0,
    rejected: 0,
  };
  for (const r of purchaseRequests) counts[r.status] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Warehouses — the registry the `Item.warehouse` strings resolve against
// ---------------------------------------------------------------------------

export const warehouses: Warehouse[] = [
  { id: "WH-01", code: "MAIN", name: "Main Warehouse", location: "Meycauayan, Bulacan", type: "main", manager: requesterFor("EMP-021").name, capacityUnits: 1200 },
  { id: "WH-02", code: "PROD", name: "Production Store", location: "Meycauayan, Bulacan — Plant 1", type: "branch", manager: requesterFor("EMP-028").name, capacityUnits: 400 },
  { id: "WH-03", code: "HOFF", name: "Head Office Store", location: "Ortigas Center, Pasig City", type: "branch", manager: requesterFor("EMP-009").name, capacityUnits: 350 },
  { id: "WH-04", code: "CEBU", name: "Branch Store — Cebu", location: "Mandaue City, Cebu", type: "branch", manager: requesterFor("EMP-032").name, capacityUnits: 250 },
  { id: "WH-05", code: "MTRP", name: "Motorpool Store", location: "Valenzuela City, Metro Manila", type: "branch", manager: requesterFor("EMP-040").name, capacityUnits: 120 },
  { id: "WH-06", code: "TRAN", name: "In-Transit (Luzon ↔ Visayas)", location: "Goods in transit between warehouses", type: "transit", manager: requesterFor("EMP-018").name, capacityUnits: 200 },
];

export function warehouseById(id: string): Warehouse | undefined {
  return warehouses.find((w) => w.id === id);
}

export function warehouseByName(name: string): Warehouse | undefined {
  return warehouses.find((w) => w.name === name);
}

export function warehouseLabel(id: string): string {
  const w = warehouseById(id);
  return w ? `${w.code} — ${w.name}` : id;
}

export function itemsInWarehouse(warehouseName: string): Item[] {
  return items.filter((i) => i.warehouse === warehouseName);
}

// ---------------------------------------------------------------------------
// Stock transfers between warehouses
// ---------------------------------------------------------------------------

export const stockTransfers: StockTransfer[] = [
  { id: "TRF-2026-011", itemId: "ITM-09", fromWarehouseId: "WH-01", toWarehouseId: "WH-04", quantity: 20, date: "2026-07-03", status: "completed" },
  { id: "TRF-2026-012", itemId: "ITM-13", fromWarehouseId: "WH-01", toWarehouseId: "WH-02", quantity: 40, date: "2026-07-06", status: "completed" },
  { id: "TRF-2026-013", itemId: "ITM-15", fromWarehouseId: "WH-01", toWarehouseId: "WH-04", quantity: 6, date: "2026-07-08", status: "completed" },
  { id: "TRF-2026-014", itemId: "ITM-12", fromWarehouseId: "WH-03", toWarehouseId: "WH-01", quantity: 30, date: "2026-07-10", status: "completed" },
  { id: "TRF-2026-015", itemId: "ITM-05", fromWarehouseId: "WH-02", toWarehouseId: "WH-01", quantity: 25, date: "2026-07-11", status: "in-transit" },
  { id: "TRF-2026-016", itemId: "ITM-16", fromWarehouseId: "WH-03", toWarehouseId: "WH-04", quantity: 24, date: "2026-07-12", status: "in-transit" },
];

export function transferValue(transfer: StockTransfer): number {
  return transfer.quantity * (itemById(transfer.itemId)?.unitCost ?? 0);
}

export const inTransitTransfers: StockTransfer[] = stockTransfers.filter(
  (t) => t.status === "in-transit",
);

export const inTransitUnits: number = inTransitTransfers.reduce(
  (sum, t) => sum + t.quantity,
  0,
);

/** One row per from → to lane, so the page can show where stock actually flows. */
export function transferRoutes(): TransferRoute[] {
  const map = new Map<string, TransferRoute>();
  for (const t of stockTransfers) {
    const key = `${t.fromWarehouseId}>${t.toWarehouseId}`;
    const route = map.get(key) ?? {
      fromWarehouseId: t.fromWarehouseId,
      toWarehouseId: t.toWarehouseId,
      transfers: 0,
      units: 0,
      value: 0,
    };
    route.transfers += 1;
    route.units += t.quantity;
    route.value += transferValue(t);
    map.set(key, route);
  }
  return [...map.values()].sort((a, b) => b.units - a.units);
}

// ---------------------------------------------------------------------------
// Valuation — weighted average across the whole stock on hand
// ---------------------------------------------------------------------------

export const valuationMethod = "Weighted Average" as const;

export function totalUnitsOnHand(): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export function weightedAverageUnitCost(): number {
  const units = totalUnitsOnHand();
  return units === 0 ? 0 : stockValue() / units;
}

/** Weighted-average unit cost of the stock sitting in one warehouse. */
export function warehouseAverageUnitCost(warehouseName: string): number {
  const stock = itemsInWarehouse(warehouseName);
  const units = stock.reduce((sum, i) => sum + i.quantity, 0);
  if (units === 0) return 0;
  const value = stock.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
  return value / units;
}

/** Registry + on-hand rollup. The transit warehouse holds in-transit units. */
export function warehouseSummaries(): WarehouseSummary[] {
  return warehouses.map((warehouse) => {
    const stock = itemsInWarehouse(warehouse.name);
    const units =
      warehouse.type === "transit"
        ? inTransitUnits
        : stock.reduce((sum, i) => sum + i.quantity, 0);
    const value =
      warehouse.type === "transit"
        ? inTransitTransfers.reduce((sum, t) => sum + transferValue(t), 0)
        : stock.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
    return {
      warehouse,
      itemCount: warehouse.type === "transit" ? inTransitTransfers.length : stock.length,
      units,
      value,
      capacityUsedPct: Math.round((units / warehouse.capacityUnits) * 100),
    };
  });
}

// ---------------------------------------------------------------------------
// Purchase orders — raised from approved requisitions
// ---------------------------------------------------------------------------

export const purchaseOrders: PurchaseOrder[] = [
  {
    id: "PO-2026-0151",
    supplierId: "SUP-04",
    requestId: "PR-2026-014",
    orderDate: "2026-07-01",
    expectedDelivery: "2026-07-08",
    status: "received",
    lines: [{ itemId: "ITM-07", quantity: 30, unitPrice: 340, receivedQty: 30 }],
  },
  {
    id: "PO-2026-0152",
    supplierId: "SUP-02",
    requestId: "PR-2026-015",
    orderDate: "2026-07-03",
    expectedDelivery: "2026-07-10",
    status: "received",
    lines: [
      { itemId: "ITM-10", quantity: 40, unitPrice: 245, receivedQty: 40 },
      { itemId: "ITM-12", quantity: 50, unitPrice: 38, receivedQty: 50 },
    ],
  },
  {
    id: "PO-2026-0153",
    supplierId: "SUP-07",
    requestId: "PR-2026-016",
    orderDate: "2026-07-06",
    expectedDelivery: "2026-07-14",
    status: "partially-received",
    lines: [{ itemId: "ITM-17", quantity: 24, unitPrice: 1250, receivedQty: 16 }],
  },
  {
    // Split award: the filter line went to Northwind on price, not to the
    // motor-pool's usual supplier — this is the price-comparison story.
    id: "PO-2026-0154",
    supplierId: "SUP-01",
    requestId: "PR-2026-016",
    orderDate: "2026-07-07",
    expectedDelivery: "2026-07-12",
    status: "partially-received",
    lines: [{ itemId: "ITM-18", quantity: 20, unitPrice: 495, receivedQty: 18 }],
  },
  {
    id: "PO-2026-0155",
    supplierId: "SUP-03",
    requestId: "PR-2026-017",
    orderDate: "2026-07-09",
    expectedDelivery: "2026-07-17",
    status: "sent",
    lines: [{ itemId: "ITM-02", quantity: 60, unitPrice: 620, receivedQty: 0 }],
  },
  {
    id: "PO-2026-0156",
    supplierId: "SUP-01",
    requestId: "PR-2026-017",
    orderDate: "2026-07-09",
    expectedDelivery: "2026-07-20",
    status: "cancelled",
    lines: [{ itemId: "ITM-02", quantity: 20, unitPrice: 655, receivedQty: 0 }],
  },
  {
    id: "PO-2026-0157",
    supplierId: "SUP-02",
    requestId: "PR-2026-015",
    orderDate: "2026-07-13",
    expectedDelivery: "2026-07-23",
    status: "draft",
    lines: [{ itemId: "ITM-11", quantity: 8, unitPrice: 3150, receivedQty: 0 }],
  },
];

export function purchaseOrderById(id: string): PurchaseOrder | undefined {
  return purchaseOrders.find((o) => o.id === id);
}

export function orderTotal(order: PurchaseOrder): number {
  return order.lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
}

export function orderOrderedQty(order: PurchaseOrder): number {
  return order.lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function orderReceivedQty(order: PurchaseOrder): number {
  return order.lines.reduce((sum, l) => sum + l.receivedQty, 0);
}

/** Receiving progress, 0–100. A cancelled PO never shows progress. */
export function orderReceivedPct(order: PurchaseOrder): number {
  if (order.status === "cancelled") return 0;
  const ordered = orderOrderedQty(order);
  return ordered === 0 ? 0 : Math.round((orderReceivedQty(order) / ordered) * 100);
}

/** Still owed by a supplier: raised, not cancelled, not fully received. */
export const openOrders: PurchaseOrder[] = purchaseOrders.filter(
  (o) => o.status === "draft" || o.status === "sent" || o.status === "partially-received",
);

export function openOrderValue(): number {
  return openOrders.reduce((sum, o) => sum + orderTotal(o), 0);
}

export const ordersReceivedThisMonth: PurchaseOrder[] = purchaseOrders.filter(
  (o) => o.status === "received" && o.orderDate.startsWith(CURRENT_MONTH),
);

export function orderStatusCounts(): Record<PurchaseOrderStatus, number> {
  const counts: Record<PurchaseOrderStatus, number> = {
    draft: 0,
    sent: 0,
    "partially-received": 0,
    received: 0,
    cancelled: 0,
  };
  for (const o of purchaseOrders) counts[o.status] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Supplier price comparison + reorder suggestions
// ---------------------------------------------------------------------------

/** The item the Purchase Orders page compares suppliers on. */
export const priceComparisonItemId = "ITM-18";

export const supplierQuotes: SupplierQuote[] = [
  { supplierId: "SUP-01", itemId: "ITM-18", unitPrice: 495, leadTimeDays: 5, lastPurchased: "2026-07-12" },
  { supplierId: "SUP-07", itemId: "ITM-18", unitPrice: 520, leadTimeDays: 3, lastPurchased: "2026-07-11" },
  { supplierId: "SUP-03", itemId: "ITM-18", unitPrice: 545, leadTimeDays: 7, lastPurchased: "2026-06-18" },
  { supplierId: "SUP-06", itemId: "ITM-18", unitPrice: 512, leadTimeDays: 10, lastPurchased: "2026-05-29" },
  { supplierId: "SUP-04", itemId: "ITM-07", unitPrice: 340, leadTimeDays: 4, lastPurchased: "2026-07-08" },
  { supplierId: "SUP-01", itemId: "ITM-07", unitPrice: 368, leadTimeDays: 6, lastPurchased: "2026-05-14" },
];

export function quotesForItem(itemId: string): SupplierQuote[] {
  return supplierQuotes
    .filter((q) => q.itemId === itemId)
    .sort((a, b) => a.unitPrice - b.unitPrice);
}

/** Who we normally buy a category from — drives the reorder suggestion. */
const preferredSupplierByCategory: Record<string, string> = {
  "Raw Materials": "SUP-03",
  Consumables: "SUP-01",
  Safety: "SUP-04",
  "Office Supplies": "SUP-02",
  Packaging: "SUP-05",
  Electrical: "SUP-06",
  "Vehicle Spares": "SUP-07",
};

export function preferredSupplierId(item: Item): string {
  return preferredSupplierByCategory[item.category] ?? "SUP-01";
}

/**
 * Low-stock alert, turned into something you can act on: top the item back up
 * to twice its reorder level, priced at its carrying cost.
 */
export function reorderSuggestions(): ReorderSuggestion[] {
  return lowStockItems()
    .map((item) => {
      const suggestedQty = Math.max(item.reorderLevel * 2 - item.quantity, item.reorderLevel);
      return {
        itemId: item.id,
        onHand: item.quantity,
        reorderLevel: item.reorderLevel,
        suggestedQty,
        supplierId: preferredSupplierId(item),
        estimatedCost: suggestedQty * item.unitCost,
      };
    })
    .sort((a, b) => b.estimatedCost - a.estimatedCost);
}

/**
 * A deterministic 13-digit barcode for an item — this demo has no scanner, but
 * the receiving desk still scans a label, so the number has to exist.
 */
export function itemBarcode(itemId: string): string {
  const item = itemById(itemId);
  if (!item) return itemId;
  const seq = item.id.replace(/\D/g, "").padStart(4, "0");
  const checksum = [...item.sku].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 100000;
  return `4800${seq}${String(checksum).padStart(5, "0")}`;
}

// ---------------------------------------------------------------------------
// Goods receipts — a posted GRN auto-raises an Accounts Payable bill
// ---------------------------------------------------------------------------

export const goodsReceipts: GoodsReceipt[] = [
  {
    id: "GRN-2026-0088",
    orderId: "PO-2026-0151",
    supplierId: "SUP-04",
    receivedDate: "2026-07-08",
    receivedBy: requesterFor("EMP-021").name,
    status: "posted",
    lines: [{ itemId: "ITM-07", orderedQty: 30, receivedQty: 30, condition: "good" }],
    match: "matched",
    invoiceRef: "SI-2026-4471",
    apBillRef: "AP-2026-0331",
  },
  {
    id: "GRN-2026-0089",
    orderId: "PO-2026-0152",
    supplierId: "SUP-02",
    receivedDate: "2026-07-10",
    receivedBy: requesterFor("EMP-009").name,
    status: "posted",
    lines: [
      { itemId: "ITM-10", orderedQty: 40, receivedQty: 40, condition: "good" },
      { itemId: "ITM-12", orderedQty: 50, receivedQty: 50, condition: "good" },
    ],
    match: "matched",
    invoiceRef: "SI-2026-2291",
    apBillRef: "AP-2026-0334",
  },
  {
    // Short delivery: the invoice bills 24, the dock counted 16.
    id: "GRN-2026-0090",
    orderId: "PO-2026-0153",
    supplierId: "SUP-07",
    receivedDate: "2026-07-11",
    receivedBy: requesterFor("EMP-040").name,
    status: "posted",
    lines: [{ itemId: "ITM-17", orderedQty: 24, receivedQty: 16, condition: "short" }],
    match: "mismatch",
    invoiceRef: "SI-2026-7712",
    apBillRef: "AP-2026-0338",
  },
  {
    // Two filters arrived crushed — booked, then flagged against the invoice.
    id: "GRN-2026-0091",
    orderId: "PO-2026-0154",
    supplierId: "SUP-01",
    receivedDate: "2026-07-12",
    receivedBy: requesterFor("EMP-028").name,
    status: "posted",
    lines: [{ itemId: "ITM-18", orderedQty: 20, receivedQty: 18, condition: "damaged" }],
    match: "mismatch",
    invoiceRef: "SI-2026-8890",
    apBillRef: "AP-2026-0340",
  },
  {
    // Counted at the dock, not yet posted — so no AP bill exists yet.
    id: "GRN-2026-0092",
    orderId: "PO-2026-0155",
    supplierId: "SUP-03",
    receivedDate: "2026-07-13",
    receivedBy: requesterFor("EMP-032").name,
    status: "draft",
    lines: [{ itemId: "ITM-02", orderedQty: 60, receivedQty: 40, condition: "short" }],
    match: "pending",
  },
];

export function goodsReceiptById(id: string): GoodsReceipt | undefined {
  return goodsReceipts.find((g) => g.id === id);
}

/** Ordered minus received — negative means the delivery came up short. */
export function receiptVariance(line: GoodsReceipt["lines"][number]): number {
  return line.receivedQty - line.orderedQty;
}

export function receiptValue(receipt: GoodsReceipt): number {
  const order = purchaseOrderById(receipt.orderId);
  return receipt.lines.reduce((sum, line) => {
    const unitPrice =
      order?.lines.find((l) => l.itemId === line.itemId)?.unitPrice ??
      itemById(line.itemId)?.unitCost ??
      0;
    return sum + line.receivedQty * unitPrice;
  }, 0);
}

export const postedReceipts: GoodsReceipt[] = goodsReceipts.filter(
  (g) => g.status === "posted",
);

export const mismatchedReceipts: GoodsReceipt[] = goodsReceipts.filter(
  (g) => g.match === "mismatch",
);

/** What the posted GRNs pushed into Accounts Payable this period. */
export function postedToApValue(): number {
  return postedReceipts.reduce((sum, g) => sum + receiptValue(g), 0);
}
