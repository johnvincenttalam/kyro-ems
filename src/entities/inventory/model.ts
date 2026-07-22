export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  contactNumber: string;
  email: string;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  category: string;
  uom: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  warehouse: string;
}

export interface StockMovement {
  id: string;
  itemId: string;
  type: "in" | "out" | "transfer" | "adjustment";
  quantity: number;
  reason: string;
  date: string;
}

export interface PurchaseRequestLine {
  itemId: string;
  quantity: number;
}

export interface PurchaseRequest {
  id: string;
  requester: string;
  department: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  lines: PurchaseRequestLine[];
}

/** A stocking location. `Warehouse.name` is what `Item.warehouse` points at. */
export type WarehouseType = "main" | "branch" | "transit";

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  location: string;
  type: WarehouseType;
  manager: string;
  /** Storage ceiling in stock units — the denominator of "capacity used". */
  capacityUnits: number;
}

/** A warehouse plus everything derived from the items sitting in it. */
export interface WarehouseSummary {
  warehouse: Warehouse;
  itemCount: number;
  units: number;
  value: number;
  capacityUsedPct: number;
}

export type StockTransferStatus = "in-transit" | "completed";

export interface StockTransfer {
  id: string;
  itemId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  quantity: number;
  date: string;
  status: StockTransferStatus;
}

/** One from → to lane, aggregated across transfers. */
export interface TransferRoute {
  fromWarehouseId: string;
  toWarehouseId: string;
  transfers: number;
  units: number;
  value: number;
}

export type PurchaseOrderStatus =
  | "draft"
  | "sent"
  | "partially-received"
  | "received"
  | "cancelled";

export interface PurchaseOrderLine {
  itemId: string;
  quantity: number;
  /** Awarded price — may differ from the item's carrying `unitCost`. */
  unitPrice: number;
  receivedQty: number;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  /** The approved requisition this PO was raised from. */
  requestId: string;
  orderDate: string;
  expectedDelivery: string;
  status: PurchaseOrderStatus;
  lines: PurchaseOrderLine[];
}

/** A supplier's standing offer for one item — the price-comparison row. */
export interface SupplierQuote {
  supplierId: string;
  itemId: string;
  unitPrice: number;
  leadTimeDays: number;
  lastPurchased: string;
}

/** An item at or below reorder level, with a suggested replenishment. */
export interface ReorderSuggestion {
  itemId: string;
  onHand: number;
  reorderLevel: number;
  suggestedQty: number;
  supplierId: string;
  estimatedCost: number;
}

export type ReceiptCondition = "good" | "damaged" | "short";

export interface GoodsReceiptLine {
  itemId: string;
  orderedQty: number;
  receivedQty: number;
  condition: ReceiptCondition;
}

export type GoodsReceiptStatus = "draft" | "posted";

/** PO ↔ GRN ↔ Invoice. `pending` = the supplier invoice hasn't landed yet. */
export type ThreeWayMatch = "matched" | "mismatch" | "pending";

export interface GoodsReceipt {
  id: string;
  orderId: string;
  supplierId: string;
  receivedDate: string;
  receivedBy: string;
  status: GoodsReceiptStatus;
  lines: GoodsReceiptLine[];
  match: ThreeWayMatch;
  /** Supplier invoice number — absent until the invoice arrives. */
  invoiceRef?: string;
  /** The Accounts Payable bill a posted GRN auto-raises in Accounting. */
  apBillRef?: string;
}
