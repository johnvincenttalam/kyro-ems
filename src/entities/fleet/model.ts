export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  type: string;
  status: "active" | "maintenance" | "retired";
  assignedDriver: string;
  odometer: number;
}

export interface WorkOrder {
  id: string;
  vehicleId: string;
  description: string;
  status: "pending" | "ongoing" | "completed";
  scheduledDate: string;
  completedDate: string | null;
  cost: number;
}

/** The domain owns work order status vocabulary — one label/badge pair, not one per page. */
export const WORK_ORDER_STATUS_LABEL: Record<WorkOrder["status"], string> = {
  pending: "Pending",
  ongoing: "Ongoing",
  completed: "Completed",
};

export const WORK_ORDER_BADGE_VARIANT: Record<WorkOrder["status"], "secondary" | "late" | "present"> = {
  pending: "secondary",
  ongoing: "late",
  completed: "present",
};

export interface FuelLog {
  id: string;
  vehicleId: string;
  date: string;
  litres: number;
  cost: number;
  odometer: number;
}

export type TripStatus = "completed" | "ongoing" | "cancelled";

export interface Trip {
  id: string;
  vehicleId: string;
  driver: string;
  startTime: string;
  endTime: string;
  distanceKm: number;
  origin: string;
  destination: string;
  purpose: string;
  startOdometer: number;
  endOdometer: number;
  fuelUsedLitres: number;
  status: TripStatus;
}

export const TRIP_STATUS_LABEL: Record<TripStatus, string> = {
  completed: "Completed",
  ongoing: "Ongoing",
  cancelled: "Cancelled",
};

export const TRIP_BADGE_VARIANT: Record<TripStatus, "present" | "late" | "secondary"> = {
  completed: "present",
  ongoing: "late",
  cancelled: "secondary",
};

// ---------------------------------------------------------------------------
// Expiry — one vocabulary shared by driver licences and compliance renewals.
// Both pages ask the same question ("is this paper still good on the cutoff?"),
// so they must not answer it with two different thresholds.
// ---------------------------------------------------------------------------

export type ExpiryStatus = "valid" | "expiring" | "expired";

/** Inside this many days of the cutoff, a document is "expiring soon". */
export const EXPIRY_SOON_DAYS = 60;

export const EXPIRY_LABEL: Record<ExpiryStatus, string> = {
  valid: "Valid",
  expiring: "Expiring soon",
  expired: "EXPIRED",
};

export const EXPIRY_BADGE_VARIANT: Record<ExpiryStatus, "present" | "late" | "absent"> = {
  valid: "present",
  expiring: "late",
  expired: "absent",
};

/** Row tint for an expiry-driven table. `valid` stays on the plain surface. */
export const EXPIRY_ROW_TINT: Record<ExpiryStatus, string> = {
  valid: "",
  expiring: "bg-late-muted/40",
  expired: "bg-absent-muted/40",
};

// ---------------------------------------------------------------------------
// Drivers — the fleet-side record for a payroll employee who drives.
// The employee (name, department, hire date) is HR's; the licence, the vehicle
// assignment, and the incident count are the fleet's.
// ---------------------------------------------------------------------------

export type LicenceType = "Professional" | "Non-Professional" | "Student Permit";

export type DriverStatus = "active" | "suspended";

export interface Driver {
  id: string;
  /** An `Employee.id` from `@/entities/payroll` — licence validity is checked
   *  against the HR record, so the two must be the same person, not two lists. */
  employeeId: string;
  licenceNumber: string;
  licenceType: LicenceType;
  /** LTO restriction codes the licence carries, e.g. "1,2". */
  restrictionCodes: string;
  licenceExpiry: string;
  assignedVehicleId: string | null;
  yearsOfService: number;
  violations: number;
  status: DriverStatus;
}

export const DRIVER_STATUS_LABEL: Record<DriverStatus, string> = {
  active: "Active",
  suspended: "Suspended",
};

export const DRIVER_BADGE_VARIANT: Record<DriverStatus, "present" | "absent"> = {
  active: "present",
  suspended: "absent",
};

// ---------------------------------------------------------------------------
// Preventive maintenance
// ---------------------------------------------------------------------------

export type ServiceType =
  | "Oil Change"
  | "Tire Rotation"
  | "Brake Inspection"
  | "Engine Tune-up"
  | "Transmission Service";

/**
 * A recurring service on one vehicle. The interval is by distance, by time, or
 * both — whichever comes first is what falls due, so both are nullable but not
 * at the same time.
 */
export interface MaintenanceSchedule {
  id: string;
  vehicleId: string;
  serviceType: ServiceType;
  intervalKm: number | null;
  intervalMonths: number | null;
  lastServiceDate: string;
  lastServiceOdometer: number;
}

export type MaintenanceStatus = "due" | "due-soon" | "ok";

export const MAINTENANCE_STATUS_LABEL: Record<MaintenanceStatus, string> = {
  due: "DUE",
  "due-soon": "DUE SOON",
  ok: "OK",
};

export const MAINTENANCE_BADGE_VARIANT: Record<MaintenanceStatus, "absent" | "late" | "present"> = {
  due: "absent",
  "due-soon": "late",
  ok: "present",
};

/** Bar fill for the interval meter — the mark, not the text. */
export const MAINTENANCE_BAR_CLASS: Record<MaintenanceStatus, string> = {
  due: "bg-absent",
  "due-soon": "bg-late",
  ok: "bg-hue",
};

// ---------------------------------------------------------------------------
// Compliance renewals
// ---------------------------------------------------------------------------

export type RenewalKind =
  | "LTO Registration"
  | "CTPL Insurance"
  | "Comprehensive Insurance"
  | "LTFRB Franchise"
  | "Emission Test";

export interface Renewal {
  id: string;
  vehicleId: string;
  kind: RenewalKind;
  /** LTO district office, insurer, or testing centre. */
  provider: string;
  /** Policy no., OR/CR no., case no. — whatever the paper is filed under. */
  referenceNo: string;
  expiryDate: string;
  /** Premium or renewal fee, in pesos. */
  amount: number;
}
