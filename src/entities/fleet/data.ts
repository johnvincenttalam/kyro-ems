/**
 * Deterministic mock dataset for the Fleet Maintenance demo — vehicles, drivers,
 * preventive-maintenance schedules, work orders, fuel logs, trips, and
 * compliance renewals. Drivers are drawn from the payroll workforce: one
 * company, one people list, so a licence can be checked against the HR record.
 */
import { employeeById, employees, type Employee } from "@/entities/payroll";
import type {
  Driver,
  ExpiryStatus,
  FuelLog,
  MaintenanceSchedule,
  MaintenanceStatus,
  Renewal,
  Trip,
  Vehicle,
  WorkOrder,
} from "./model";
import { EXPIRY_SOON_DAYS } from "./model";

/** Period aggregates are measured against this cutoff, not the wall clock. */
export const fleetAsOf = "2026-07-13";
const CURRENT_MONTH = fleetAsOf.slice(0, 7);
const PREVIOUS_MONTH = "2026-06";
/** Day of the month the cutoff lands on — the month-over-month comparison is
 *  month-to-date vs the *same slice* of last month, not vs a full month. */
const AS_OF_DAY = Number(fleetAsOf.slice(8, 10));

// ---------------------------------------------------------------------------
// Date helpers — ISO in, ISO out, UTC throughout so a timezone can't shift a
// licence expiry across the cutoff.
// ---------------------------------------------------------------------------

const MS_PER_DAY = 86_400_000;

/** Days from `from` (default: the cutoff) to `iso`. Negative = already past. */
export function daysUntil(iso: string, from: string = fleetAsOf): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);
}

export function daysSince(iso: string, from: string = fleetAsOf): number {
  return -daysUntil(iso, from);
}

/** Add whole months to an ISO date, clamping the day into the target month. */
export function addMonths(iso: string, months: number): string {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Valid / expiring-soon / expired, measured against the cutoff. */
export function expiryStatus(iso: string): ExpiryStatus {
  const days = daysUntil(iso);
  if (days < 0) return "expired";
  if (days <= EXPIRY_SOON_DAYS) return "expiring";
  return "valid";
}

/** Sort key that floats the trouble to the top: expired, then soonest expiry. */
function expiryRank(iso: string): number {
  return daysUntil(iso);
}

// ---------------------------------------------------------------------------
// The driver roster — payroll employees, not a parallel people list.
// ---------------------------------------------------------------------------

/**
 * Everyone who drives for the company: the payroll's actual Drivers first, then
 * the rest of Logistics topped up behind them (a warehouse supervisor covering
 * a run is normal in a fleet this size, and it keeps the roster the same length
 * as the vehicle list).
 */
const driverPool: Employee[] = (() => {
  const logistics = employees.filter((e) => e.department === "Logistics");
  const drivers = logistics.filter((e) => e.position === "Driver");
  const rest = logistics.filter((e) => e.position !== "Driver");
  return [...drivers, ...rest];
})();

function driverEmployeeAt(index: number): Employee {
  return driverPool[index % driverPool.length];
}

function driverAt(index: number): string {
  return driverEmployeeAt(index).fullName;
}

const UNASSIGNED = "Unassigned";

// ---------------------------------------------------------------------------
// Vehicles
// ---------------------------------------------------------------------------

export const vehicles: Vehicle[] = [
  { id: "VEH-01", plateNumber: "NBC-1234", model: "Toyota Hilux 2.4 G", type: "Pickup", status: "active", assignedDriver: driverAt(0), odometer: 84210 },
  { id: "VEH-02", plateNumber: "XYZ-4821", model: "Isuzu Elf NLR", type: "Light Truck", status: "active", assignedDriver: driverAt(1), odometer: 132480 },
  { id: "VEH-03", plateNumber: "ABD-7712", model: "Mitsubishi L300 FB", type: "Van", status: "active", assignedDriver: driverAt(2), odometer: 96755 },
  { id: "VEH-04", plateNumber: "CVR-2288", model: "Toyota Hiace Commuter", type: "Van", status: "maintenance", assignedDriver: driverAt(3), odometer: 118940 },
  { id: "VEH-05", plateNumber: "PLT-9034", model: "Isuzu Forward FRR", type: "6-Wheeler Truck", status: "active", assignedDriver: driverAt(4), odometer: 204310 },
  { id: "VEH-06", plateNumber: "DGT-5561", model: "Honda Click 160", type: "Motorcycle", status: "active", assignedDriver: driverAt(5), odometer: 21870 },
  { id: "VEH-07", plateNumber: "KLM-3390", model: "Ford Ranger XLS", type: "Pickup", status: "maintenance", assignedDriver: driverAt(6), odometer: 73505 },
  { id: "VEH-08", plateNumber: "RTS-8845", model: "Hino 300 Series", type: "Light Truck", status: "active", assignedDriver: driverAt(7), odometer: 158620 },
  { id: "VEH-09", plateNumber: "ZEB-1102", model: "Nissan NV350 Urvan", type: "Van", status: "retired", assignedDriver: UNASSIGNED, odometer: 287400 },
  { id: "VEH-10", plateNumber: "QWE-6674", model: "Suzuki Carry Utility", type: "Utility Van", status: "retired", assignedDriver: UNASSIGNED, odometer: 261055 },
];

export function vehicleById(id: string): Vehicle | undefined {
  return vehicles.find((v) => v.id === id);
}

export function vehicleLabel(id: string): string {
  const v = vehicleById(id);
  return v ? `${v.plateNumber} — ${v.model}` : id;
}

// ---------------------------------------------------------------------------
// Work orders
// ---------------------------------------------------------------------------

export const workOrders: WorkOrder[] = [
  { id: "WO-1001", vehicleId: "VEH-04", description: "Transmission overhaul — slipping on 3rd gear", status: "ongoing", scheduledDate: "2026-07-08", completedDate: null, cost: 48500 },
  { id: "WO-1002", vehicleId: "VEH-07", description: "Clutch replacement and flywheel resurfacing", status: "ongoing", scheduledDate: "2026-07-10", completedDate: null, cost: 32750 },
  { id: "WO-1003", vehicleId: "VEH-01", description: "10,000 km preventive maintenance service", status: "pending", scheduledDate: "2026-07-18", completedDate: null, cost: 6800 },
  { id: "WO-1004", vehicleId: "VEH-02", description: "Brake pad and rotor replacement (front)", status: "pending", scheduledDate: "2026-07-20", completedDate: null, cost: 12400 },
  { id: "WO-1005", vehicleId: "VEH-05", description: "Tire rotation and wheel alignment", status: "pending", scheduledDate: "2026-07-06", completedDate: null, cost: 9500 },
  { id: "WO-1006", vehicleId: "VEH-08", description: "Aircon compressor repair", status: "pending", scheduledDate: "2026-07-24", completedDate: null, cost: 18900 },
  { id: "WO-1007", vehicleId: "VEH-03", description: "Change oil and fuel filter replacement", status: "completed", scheduledDate: "2026-06-24", completedDate: "2026-06-24", cost: 5400 },
  { id: "WO-1008", vehicleId: "VEH-06", description: "Chain and sprocket replacement", status: "completed", scheduledDate: "2026-06-28", completedDate: "2026-06-29", cost: 3250 },
  { id: "WO-1009", vehicleId: "VEH-05", description: "Battery replacement — 3SM heavy duty", status: "completed", scheduledDate: "2026-07-01", completedDate: "2026-07-01", cost: 8750 },
  { id: "WO-1010", vehicleId: "VEH-01", description: "Radiator flush and coolant top-up", status: "completed", scheduledDate: "2026-07-03", completedDate: "2026-07-04", cost: 4200 },
  { id: "WO-1011", vehicleId: "VEH-02", description: "Headlight assembly replacement", status: "completed", scheduledDate: "2026-07-05", completedDate: "2026-07-05", cost: 6100 },
  { id: "WO-1012", vehicleId: "VEH-08", description: "Suspension bushing replacement (rear)", status: "completed", scheduledDate: "2026-07-09", completedDate: "2026-07-11", cost: 15600 },
];

export const openWorkOrders: WorkOrder[] = workOrders.filter(
  (w) => w.status === "pending" || w.status === "ongoing",
);

/** Scheduled before the cutoff and still not finished — the "chase me" list. */
export const overdueWorkOrders: WorkOrder[] = openWorkOrders.filter(
  (w) => w.scheduledDate < fleetAsOf,
);

export const totalMaintenanceCost: number = workOrders.reduce((s, w) => s + w.cost, 0);

export function workOrdersForVehicle(vehicleId: string): WorkOrder[] {
  return workOrders.filter((w) => w.vehicleId === vehicleId);
}

// ---------------------------------------------------------------------------
// Fuel logs
// ---------------------------------------------------------------------------

export const fuelLogs: FuelLog[] = [
  { id: "FL-3001", vehicleId: "VEH-01", date: "2026-07-01", litres: 52.4, cost: 3406, odometer: 83420 },
  { id: "FL-3002", vehicleId: "VEH-02", date: "2026-07-01", litres: 88.0, cost: 5720, odometer: 131700 },
  { id: "FL-3003", vehicleId: "VEH-05", date: "2026-07-02", litres: 140.5, cost: 9132, odometer: 203380 },
  { id: "FL-3004", vehicleId: "VEH-03", date: "2026-07-03", litres: 45.2, cost: 2938, odometer: 96120 },
  { id: "FL-3005", vehicleId: "VEH-06", date: "2026-07-03", litres: 7.8, cost: 507, odometer: 21540 },
  { id: "FL-3006", vehicleId: "VEH-08", date: "2026-07-04", litres: 96.3, cost: 6260, odometer: 157910 },
  { id: "FL-3007", vehicleId: "VEH-01", date: "2026-07-06", litres: 48.9, cost: 3179, odometer: 83980 },
  { id: "FL-3008", vehicleId: "VEH-02", date: "2026-07-07", litres: 84.6, cost: 5499, odometer: 132150 },
  { id: "FL-3009", vehicleId: "VEH-05", date: "2026-07-08", litres: 135.0, cost: 8775, odometer: 203910 },
  { id: "FL-3010", vehicleId: "VEH-03", date: "2026-07-09", litres: 43.7, cost: 2841, odometer: 96480 },
  { id: "FL-3011", vehicleId: "VEH-08", date: "2026-07-10", litres: 92.1, cost: 5987, odometer: 158290 },
  { id: "FL-3012", vehicleId: "VEH-06", date: "2026-07-10", litres: 8.1, cost: 527, odometer: 21730 },
  { id: "FL-3013", vehicleId: "VEH-01", date: "2026-07-11", litres: 50.2, cost: 3263, odometer: 84150 },
  { id: "FL-3014", vehicleId: "VEH-05", date: "2026-07-12", litres: 138.4, cost: 8996, odometer: 204190 },
  // ---- Last month (June), for the month-over-month comparison ----
  { id: "FL-2901", vehicleId: "VEH-01", date: "2026-06-02", litres: 51.0, cost: 3417, odometer: 82150 },
  { id: "FL-2902", vehicleId: "VEH-02", date: "2026-06-02", litres: 87.2, cost: 5842, odometer: 129800 },
  { id: "FL-2903", vehicleId: "VEH-05", date: "2026-06-03", litres: 142.0, cost: 9514, odometer: 201000 },
  { id: "FL-2904", vehicleId: "VEH-03", date: "2026-06-04", litres: 46.0, cost: 3082, odometer: 94900 },
  { id: "FL-2905", vehicleId: "VEH-06", date: "2026-06-04", litres: 8.0, cost: 536, odometer: 20900 },
  { id: "FL-2906", vehicleId: "VEH-08", date: "2026-06-05", litres: 95.0, cost: 6365, odometer: 155900 },
  { id: "FL-2907", vehicleId: "VEH-01", date: "2026-06-07", litres: 49.4, cost: 3310, odometer: 82660 },
  { id: "FL-2908", vehicleId: "VEH-05", date: "2026-06-08", litres: 137.5, cost: 9212, odometer: 201700 },
  { id: "FL-2909", vehicleId: "VEH-02", date: "2026-06-09", litres: 85.8, cost: 5748, odometer: 130300 },
  { id: "FL-2910", vehicleId: "VEH-03", date: "2026-06-10", litres: 44.8, cost: 3002, odometer: 95300 },
  { id: "FL-2911", vehicleId: "VEH-08", date: "2026-06-11", litres: 93.4, cost: 6258, odometer: 156500 },
  { id: "FL-2912", vehicleId: "VEH-06", date: "2026-06-11", litres: 7.9, cost: 529, odometer: 21050 },
  { id: "FL-2913", vehicleId: "VEH-01", date: "2026-06-12", litres: 50.6, cost: 3390, odometer: 83000 },
  { id: "FL-2914", vehicleId: "VEH-05", date: "2026-06-13", litres: 139.0, cost: 9313, odometer: 202300 },
  { id: "FL-3015", vehicleId: "VEH-02", date: "2026-06-27", litres: 86.5, cost: 5623, odometer: 131240 },
];

const fuelThisMonth = fuelLogs.filter((f) => f.date.startsWith(CURRENT_MONTH));

export const fuelCostThisMonth: number = fuelThisMonth.reduce((s, f) => s + f.cost, 0);

export const litresThisMonth: number =
  Math.round(fuelThisMonth.reduce((s, f) => s + f.litres, 0) * 10) / 10;

/**
 * Month-over-month is month-to-**date** against the *same slice* of last month.
 * Comparing 13 days of July against a whole June would read as a 60% collapse
 * in fuel spend that never happened.
 */
const fuelSamePeriodLastMonth = fuelLogs.filter(
  (f) => f.date.startsWith(PREVIOUS_MONTH) && Number(f.date.slice(8, 10)) <= AS_OF_DAY,
);

export const fuelCostSamePeriodLastMonth: number = fuelSamePeriodLastMonth.reduce(
  (s, f) => s + f.cost,
  0,
);

export const litresSamePeriodLastMonth: number =
  Math.round(fuelSamePeriodLastMonth.reduce((s, f) => s + f.litres, 0) * 10) / 10;

function changePct(now: number, before: number): number {
  if (before === 0) return 0;
  return Math.round(((now - before) / before) * 1000) / 10;
}

export const fuelCostChangePct: number = changePct(fuelCostThisMonth, fuelCostSamePeriodLastMonth);
export const litresChangePct: number = changePct(litresThisMonth, litresSamePeriodLastMonth);

/** Fuel-only efficiency for one vehicle, derived from its own pump receipts. */
export interface VehicleFuelEfficiency {
  vehicle: Vehicle;
  fills: number;
  litres: number;
  cost: number;
  distanceKm: number;
  kmPerLitre: number;
  costPerKm: number;
}

/**
 * Efficiency is measured tank-to-tank: the distance is the odometer span
 * between the first and last fill of the month, and the litres counted are
 * every fill *after* the first — the first tank is what got the vehicle to the
 * starting odometer, so charging it against this month's distance would flatter
 * nothing and distort everything. A vehicle with fewer than two fills has no
 * span yet and is left out.
 */
export function fuelEfficiency(): VehicleFuelEfficiency[] {
  const rows: VehicleFuelEfficiency[] = [];

  for (const vehicle of vehicles) {
    const logs = fuelThisMonth
      .filter((f) => f.vehicleId === vehicle.id)
      .sort((a, b) => a.odometer - b.odometer);
    if (logs.length < 2) continue;

    const distanceKm = logs[logs.length - 1].odometer - logs[0].odometer;
    const consumed = logs.slice(1);
    const litres = Math.round(consumed.reduce((s, f) => s + f.litres, 0) * 10) / 10;
    const cost = consumed.reduce((s, f) => s + f.cost, 0);

    rows.push({
      vehicle,
      fills: logs.length,
      litres,
      cost,
      distanceKm,
      kmPerLitre: litres > 0 ? Math.round((distanceKm / litres) * 10) / 10 : 0,
      costPerKm: distanceKm > 0 ? Math.round((cost / distanceKm) * 100) / 100 : 0,
    });
  }

  return rows.sort((a, b) => b.kmPerLitre - a.kmPerLitre);
}

/** Fleet-wide km/L — distance and litres pooled, not an average of averages. */
export const fleetKmPerLitre: number = (() => {
  const rows = fuelEfficiency();
  const km = rows.reduce((s, r) => s + r.distanceKm, 0);
  const l = rows.reduce((s, r) => s + r.litres, 0);
  return l > 0 ? Math.round((km / l) * 10) / 10 : 0;
})();

export const fleetCostPerKm: number = (() => {
  const rows = fuelEfficiency();
  const km = rows.reduce((s, r) => s + r.distanceKm, 0);
  const cost = rows.reduce((s, r) => s + r.cost, 0);
  return km > 0 ? Math.round((cost / km) * 100) / 100 : 0;
})();

/** Newest fill first — a fuel log is read from the last receipt backwards. */
export function fuelLogsNewestFirst(): FuelLog[] {
  return [...fuelLogs].sort((a, b) => b.date.localeCompare(a.date));
}

// ---------------------------------------------------------------------------
// Trips
// ---------------------------------------------------------------------------

export const trips: Trip[] = [
  { id: "TR-7001", vehicleId: "VEH-02", driver: driverAt(1), startTime: "2026-07-01T06:30", endTime: "2026-07-01T14:10", distanceKm: 182, origin: "Warehouse — Cavite", destination: "Makati CBD", purpose: "Client delivery", startOdometer: 131720, endOdometer: 131902, fuelUsedLitres: 34.3, status: "completed" },
  { id: "TR-7002", vehicleId: "VEH-05", driver: driverAt(4), startTime: "2026-07-02T05:45", endTime: "2026-07-02T18:20", distanceKm: 412, origin: "Warehouse — Cavite", destination: "Clark, Pampanga", purpose: "Bulk stock transfer", startOdometer: 203400, endOdometer: 203812, fuelUsedLitres: 139.2, status: "completed" },
  { id: "TR-7003", vehicleId: "VEH-03", driver: driverAt(2), startTime: "2026-07-03T08:00", endTime: "2026-07-03T12:40", distanceKm: 96, origin: "Warehouse — Cavite", destination: "Laguna Technopark", purpose: "Supplier pickup", startOdometer: 96180, endOdometer: 96276, fuelUsedLitres: 11.7, status: "completed" },
  { id: "TR-7004", vehicleId: "VEH-01", driver: driverAt(0), startTime: "2026-07-03T07:15", endTime: "2026-07-03T16:05", distanceKm: 148, origin: "Head Office — Pasig", destination: "Batangas Port", purpose: "Site inspection", startOdometer: 83600, endOdometer: 83748, fuelUsedLitres: 20.0, status: "completed" },
  { id: "TR-7005", vehicleId: "VEH-08", driver: driverAt(7), startTime: "2026-07-04T06:00", endTime: "2026-07-04T17:30", distanceKm: 305, origin: "Warehouse — Cavite", destination: "Subic Freeport", purpose: "Client delivery", startOdometer: 157950, endOdometer: 158255, fuelUsedLitres: 74.4, status: "completed" },
  { id: "TR-7006", vehicleId: "VEH-06", driver: driverAt(5), startTime: "2026-07-06T09:00", endTime: "2026-07-06T13:15", distanceKm: 54, origin: "Head Office — Pasig", destination: "Quezon City", purpose: "Document run", startOdometer: 21560, endOdometer: 21614, fuelUsedLitres: 2.3, status: "completed" },
  { id: "TR-7007", vehicleId: "VEH-02", driver: driverAt(1), startTime: "2026-07-07T06:20", endTime: "2026-07-07T15:45", distanceKm: 224, origin: "Warehouse — Cavite", destination: "Calamba, Laguna", purpose: "Client delivery", startOdometer: 132180, endOdometer: 132404, fuelUsedLitres: 42.3, status: "completed" },
  { id: "TR-7008", vehicleId: "VEH-05", driver: driverAt(4), startTime: "2026-07-08T05:30", endTime: "2026-07-08T19:00", distanceKm: 468, origin: "Warehouse — Cavite", destination: "Manila North Harbor", purpose: "Bulk stock transfer", startOdometer: 203820, endOdometer: 204288, fuelUsedLitres: 158.1, status: "completed" },
  { id: "TR-7009", vehicleId: "VEH-03", driver: driverAt(2), startTime: "2026-07-09T08:30", endTime: "2026-07-09T14:50", distanceKm: 118, origin: "Warehouse — Cavite", destination: "BGC, Taguig", purpose: "Supplier pickup", startOdometer: 96520, endOdometer: 96638, fuelUsedLitres: 14.4, status: "completed" },
  { id: "TR-7010", vehicleId: "VEH-08", driver: driverAt(7), startTime: "2026-07-10T06:10", endTime: "2026-07-10T16:40", distanceKm: 287, origin: "Warehouse — Cavite", destination: "Clark, Pampanga", purpose: "Client delivery", startOdometer: 158300, endOdometer: 158587, fuelUsedLitres: 70.0, status: "completed" },
  { id: "TR-7011", vehicleId: "VEH-01", driver: driverAt(0), startTime: "2026-07-11T07:00", endTime: "2026-07-11T15:20", distanceKm: 163, origin: "Head Office — Pasig", destination: "Laguna Technopark", purpose: "Site inspection", startOdometer: 84000, endOdometer: 84163, fuelUsedLitres: 22.0, status: "completed" },
  { id: "TR-7012", vehicleId: "VEH-06", driver: driverAt(5), startTime: "2026-07-12T09:30", endTime: "2026-07-12T12:05", distanceKm: 41, origin: "Head Office — Pasig", destination: "Makati CBD", purpose: "Document run", startOdometer: 21780, endOdometer: 21821, fuelUsedLitres: 1.7, status: "completed" },
  { id: "TR-7013", vehicleId: "VEH-02", driver: driverAt(1), startTime: "2026-07-13T06:15", endTime: "2026-07-13T17:30", distanceKm: 96, origin: "Warehouse — Cavite", destination: "Batangas Port", purpose: "Client delivery", startOdometer: 132480, endOdometer: 132576, fuelUsedLitres: 18.1, status: "ongoing" },
  { id: "TR-7014", vehicleId: "VEH-07", driver: driverAt(6), startTime: "2026-07-09T07:00", endTime: "2026-07-09T07:00", distanceKm: 0, origin: "Head Office — Pasig", destination: "Subic Freeport", purpose: "Staff shuttle", startOdometer: 73505, endOdometer: 73505, fuelUsedLitres: 0, status: "cancelled" },
];

/** Cancelled trips carry no odometer, so they contribute nothing either way. */
export const distanceThisMonth: number = trips
  .filter((t) => t.startTime.startsWith(CURRENT_MONTH) && t.status !== "cancelled")
  .reduce((s, t) => s + t.distanceKm, 0);

const tripsThisMonth = trips.filter((t) => t.startTime.startsWith(CURRENT_MONTH));

export const completedTripsThisMonth: number = tripsThisMonth.filter(
  (t) => t.status === "completed",
).length;

export const avgTripDistanceThisMonth: number = (() => {
  const done = tripsThisMonth.filter((t) => t.status === "completed");
  if (done.length === 0) return 0;
  return Math.round(done.reduce((s, t) => s + t.distanceKm, 0) / done.length);
})();

/** Hours between a trip's start and end, to one decimal. */
export function tripDurationHours(trip: Trip): number {
  const ms = Date.parse(`${trip.endTime}:00Z`) - Date.parse(`${trip.startTime}:00Z`);
  return Math.round((ms / 3_600_000) * 10) / 10;
}

/** Newest first — a trip log is read from the most recent run backwards. */
export function tripsNewestFirst(): Trip[] {
  return [...trips].sort((a, b) => b.startTime.localeCompare(a.startTime));
}

// ---------------------------------------------------------------------------
// Drivers
// ---------------------------------------------------------------------------

/**
 * One driver record per vehicle in service (VEH-01…VEH-08), each pointing at
 * the payroll employee already named as that vehicle's `assignedDriver` — the
 * roster and the vehicle registry cannot drift apart because both index the
 * same pool.
 */
export const drivers: Driver[] = [
  { id: "DRV-01", employeeId: driverEmployeeAt(0).id, licenceNumber: "N01-24-118342", licenceType: "Professional", restrictionCodes: "1,2,3", licenceExpiry: "2026-11-22", assignedVehicleId: "VEH-01", yearsOfService: 6, violations: 0, status: "active" },
  { id: "DRV-02", employeeId: driverEmployeeAt(1).id, licenceNumber: "D03-22-704915", licenceType: "Professional", restrictionCodes: "1,2,3,8", licenceExpiry: "2026-08-05", assignedVehicleId: "VEH-02", yearsOfService: 9, violations: 2, status: "active" },
  { id: "DRV-03", employeeId: driverEmployeeAt(2).id, licenceNumber: "N02-23-556108", licenceType: "Professional", restrictionCodes: "1,2", licenceExpiry: "2026-06-28", assignedVehicleId: "VEH-03", yearsOfService: 4, violations: 1, status: "active" },
  { id: "DRV-04", employeeId: driverEmployeeAt(3).id, licenceNumber: "C05-21-332970", licenceType: "Professional", restrictionCodes: "1,2,3", licenceExpiry: "2027-03-14", assignedVehicleId: "VEH-04", yearsOfService: 11, violations: 0, status: "active" },
  { id: "DRV-05", employeeId: driverEmployeeAt(4).id, licenceNumber: "D01-20-889264", licenceType: "Professional", restrictionCodes: "1,2,3,8", licenceExpiry: "2026-09-02", assignedVehicleId: "VEH-05", yearsOfService: 14, violations: 1, status: "active" },
  { id: "DRV-06", employeeId: driverEmployeeAt(5).id, licenceNumber: "N04-25-471033", licenceType: "Non-Professional", restrictionCodes: "1", licenceExpiry: "2026-05-10", assignedVehicleId: "VEH-06", yearsOfService: 2, violations: 4, status: "suspended" },
  { id: "DRV-07", employeeId: driverEmployeeAt(6).id, licenceNumber: "N03-23-620577", licenceType: "Non-Professional", restrictionCodes: "1,2", licenceExpiry: "2028-01-19", assignedVehicleId: "VEH-07", yearsOfService: 3, violations: 0, status: "active" },
  { id: "DRV-08", employeeId: driverEmployeeAt(7).id, licenceNumber: "D02-22-145886", licenceType: "Professional", restrictionCodes: "1,2,3", licenceExpiry: "2026-07-31", assignedVehicleId: "VEH-08", yearsOfService: 7, violations: 3, status: "active" },
];

/** A driver joined to the HR record its licence is checked against. */
export interface DriverRecord {
  driver: Driver;
  employee: Employee;
  vehicle: Vehicle | undefined;
  daysToExpiry: number;
  licenceStatus: ExpiryStatus;
}

/** Licence trouble floats to the top: expired first, then soonest to expire. */
export function driverRecords(): DriverRecord[] {
  return drivers
    .map((driver) => ({
      driver,
      // Every driver is seeded from the payroll pool, so the join always lands.
      employee: employeeById(driver.employeeId)!,
      vehicle: driver.assignedVehicleId ? vehicleById(driver.assignedVehicleId) : undefined,
      daysToExpiry: daysUntil(driver.licenceExpiry),
      licenceStatus: expiryStatus(driver.licenceExpiry),
    }))
    .sort((a, b) => expiryRank(a.driver.licenceExpiry) - expiryRank(b.driver.licenceExpiry));
}

export const activeDrivers: Driver[] = drivers.filter((d) => d.status === "active");

export const expiredLicences: Driver[] = drivers.filter(
  (d) => expiryStatus(d.licenceExpiry) === "expired",
);

export const expiringLicences: Driver[] = drivers.filter(
  (d) => expiryStatus(d.licenceExpiry) === "expiring",
);

export const totalDriverViolations: number = drivers.reduce((s, d) => s + d.violations, 0);

// ---------------------------------------------------------------------------
// Preventive maintenance
// ---------------------------------------------------------------------------

export const maintenanceSchedules: MaintenanceSchedule[] = [
  { id: "PM-01", vehicleId: "VEH-01", serviceType: "Oil Change", intervalKm: 5000, intervalMonths: 6, lastServiceDate: "2026-04-20", lastServiceOdometer: 79400 },
  { id: "PM-02", vehicleId: "VEH-01", serviceType: "Brake Inspection", intervalKm: 20000, intervalMonths: null, lastServiceDate: "2025-10-01", lastServiceOdometer: 68500 },
  { id: "PM-03", vehicleId: "VEH-02", serviceType: "Brake Inspection", intervalKm: 20000, intervalMonths: 12, lastServiceDate: "2025-09-05", lastServiceOdometer: 111000 },
  { id: "PM-04", vehicleId: "VEH-02", serviceType: "Oil Change", intervalKm: 5000, intervalMonths: 6, lastServiceDate: "2026-06-10", lastServiceOdometer: 130100 },
  { id: "PM-05", vehicleId: "VEH-03", serviceType: "Oil Change", intervalKm: 5000, intervalMonths: 6, lastServiceDate: "2026-02-18", lastServiceOdometer: 92300 },
  { id: "PM-06", vehicleId: "VEH-03", serviceType: "Engine Tune-up", intervalKm: 40000, intervalMonths: 24, lastServiceDate: "2025-11-10", lastServiceOdometer: 88000 },
  { id: "PM-07", vehicleId: "VEH-04", serviceType: "Transmission Service", intervalKm: 60000, intervalMonths: 36, lastServiceDate: "2024-03-12", lastServiceOdometer: 62000 },
  { id: "PM-08", vehicleId: "VEH-05", serviceType: "Engine Tune-up", intervalKm: 40000, intervalMonths: 24, lastServiceDate: "2025-02-14", lastServiceOdometer: 162500 },
  { id: "PM-09", vehicleId: "VEH-05", serviceType: "Oil Change", intervalKm: 8000, intervalMonths: 6, lastServiceDate: "2026-05-22", lastServiceOdometer: 198600 },
  { id: "PM-10", vehicleId: "VEH-06", serviceType: "Brake Inspection", intervalKm: null, intervalMonths: 6, lastServiceDate: "2026-01-05", lastServiceOdometer: 18900 },
  { id: "PM-11", vehicleId: "VEH-07", serviceType: "Brake Inspection", intervalKm: 20000, intervalMonths: 12, lastServiceDate: "2025-06-30", lastServiceOdometer: 55000 },
  { id: "PM-12", vehicleId: "VEH-08", serviceType: "Tire Rotation", intervalKm: 10000, intervalMonths: 12, lastServiceDate: "2026-01-08", lastServiceOdometer: 148900 },
  { id: "PM-13", vehicleId: "VEH-08", serviceType: "Oil Change", intervalKm: 8000, intervalMonths: 6, lastServiceDate: "2026-04-02", lastServiceOdometer: 153800 },
];

/** A schedule with its next-due point and how far through the interval it is. */
export interface MaintenanceDue {
  schedule: MaintenanceSchedule;
  vehicle: Vehicle;
  currentOdometer: number;
  nextDueOdometer: number | null;
  nextDueDate: string | null;
  /** Kilometres still to run before the service falls due. Negative = overrun. */
  kmRemaining: number | null;
  daysRemaining: number | null;
  /** 0–100+, the *closer* of the two axes — whichever comes first is the one
   *  that decides, so a distance interval and a time interval can't cancel out. */
  progressPct: number;
  status: MaintenanceStatus;
}

/** Inside this share of the interval, a service is "due soon". */
const DUE_SOON_PCT = 85;
/** Rounded month for turning a months interval into an elapsed percentage. */
const DAYS_PER_MONTH = 30.44;

export function maintenanceDueList(): MaintenanceDue[] {
  const rows: MaintenanceDue[] = [];

  for (const schedule of maintenanceSchedules) {
    const vehicle = vehicleById(schedule.vehicleId);
    if (!vehicle) continue;

    const kmProgress =
      schedule.intervalKm === null
        ? 0
        : ((vehicle.odometer - schedule.lastServiceOdometer) / schedule.intervalKm) * 100;
    const timeProgress =
      schedule.intervalMonths === null
        ? 0
        : (daysSince(schedule.lastServiceDate) /
            (schedule.intervalMonths * DAYS_PER_MONTH)) *
          100;

    const progressPct = Math.max(0, Math.round(Math.max(kmProgress, timeProgress)));
    const status: MaintenanceStatus =
      progressPct >= 100 ? "due" : progressPct >= DUE_SOON_PCT ? "due-soon" : "ok";

    const nextDueOdometer =
      schedule.intervalKm === null ? null : schedule.lastServiceOdometer + schedule.intervalKm;
    const nextDueDate =
      schedule.intervalMonths === null
        ? null
        : addMonths(schedule.lastServiceDate, schedule.intervalMonths);

    rows.push({
      schedule,
      vehicle,
      currentOdometer: vehicle.odometer,
      nextDueOdometer,
      nextDueDate,
      kmRemaining: nextDueOdometer === null ? null : nextDueOdometer - vehicle.odometer,
      daysRemaining: nextDueDate === null ? null : daysUntil(nextDueDate),
      progressPct,
      status,
    });
  }

  // Most overrun first — the list is a work queue, not a registry.
  return rows.sort((a, b) => b.progressPct - a.progressPct);
}

export function maintenanceStatusCounts(): Record<MaintenanceStatus, number> {
  const counts: Record<MaintenanceStatus, number> = { due: 0, "due-soon": 0, ok: 0 };
  for (const row of maintenanceDueList()) counts[row.status] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Compliance renewals
// ---------------------------------------------------------------------------

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * The LTO renews a vehicle in the month matching the **last digit of its
 * plate** — 1 is January through 9 is September, and 0 is October. It is the
 * one date on this page nobody gets to choose.
 */
export function plateEndingMonth(plateNumber: string): string {
  const lastDigit = Number(plateNumber.slice(-1));
  if (Number.isNaN(lastDigit)) return "—";
  return MONTH_NAMES[(lastDigit === 0 ? 10 : lastDigit) - 1];
}

export const renewals: Renewal[] = [
  // VEH-01 · NBC-1234 — plate ends in 4 → April
  { id: "RN-01", vehicleId: "VEH-01", kind: "LTO Registration", provider: "LTO Pasig District Office", referenceNo: "OR-4471209", expiryDate: "2027-04-30", amount: 3520 },
  { id: "RN-02", vehicleId: "VEH-01", kind: "CTPL Insurance", provider: "Malayan Insurance", referenceNo: "CTPL-2026-118342", expiryDate: "2027-04-30", amount: 1120 },
  { id: "RN-03", vehicleId: "VEH-01", kind: "Comprehensive Insurance", provider: "Standard Insurance", referenceNo: "POL-CI-889201", expiryDate: "2026-08-14", amount: 24500 },
  { id: "RN-04", vehicleId: "VEH-01", kind: "Emission Test", provider: "Greenfield Emission Testing Center", referenceNo: "ETC-260415-114", expiryDate: "2027-04-15", amount: 560 },

  // VEH-02 · XYZ-4821 — plate ends in 1 → January
  { id: "RN-05", vehicleId: "VEH-02", kind: "LTO Registration", provider: "LTO Cavite District Office", referenceNo: "OR-4482013", expiryDate: "2027-01-31", amount: 5840 },
  { id: "RN-06", vehicleId: "VEH-02", kind: "CTPL Insurance", provider: "Prudential Guarantee", referenceNo: "CTPL-2026-704915", expiryDate: "2027-01-31", amount: 1560 },
  { id: "RN-07", vehicleId: "VEH-02", kind: "Comprehensive Insurance", provider: "Pioneer Insurance", referenceNo: "POL-CI-771480", expiryDate: "2026-07-05", amount: 38400 },
  { id: "RN-08", vehicleId: "VEH-02", kind: "Emission Test", provider: "Greenfield Emission Testing Center", referenceNo: "ETC-260112-208", expiryDate: "2027-01-12", amount: 620 },

  // VEH-03 · ABD-7712 — plate ends in 2 → February
  { id: "RN-09", vehicleId: "VEH-03", kind: "LTO Registration", provider: "LTO Cavite District Office", referenceNo: "OR-4490877", expiryDate: "2027-02-28", amount: 4180 },
  { id: "RN-10", vehicleId: "VEH-03", kind: "CTPL Insurance", provider: "Malayan Insurance", referenceNo: "CTPL-2026-556108", expiryDate: "2027-02-28", amount: 1240 },
  { id: "RN-11", vehicleId: "VEH-03", kind: "LTFRB Franchise", provider: "LTFRB NCR", referenceNo: "CPC-2021-04471", expiryDate: "2026-07-18", amount: 14800 },
  { id: "RN-12", vehicleId: "VEH-03", kind: "Emission Test", provider: "Sta. Rosa Testing Center", referenceNo: "ETC-260220-093", expiryDate: "2027-02-20", amount: 560 },

  // VEH-04 · CVR-2288 — plate ends in 8 → August
  { id: "RN-13", vehicleId: "VEH-04", kind: "LTO Registration", provider: "LTO Pasig District Office", referenceNo: "OR-4503341", expiryDate: "2026-08-31", amount: 4620 },
  { id: "RN-14", vehicleId: "VEH-04", kind: "CTPL Insurance", provider: "Prudential Guarantee", referenceNo: "CTPL-2025-332970", expiryDate: "2026-08-31", amount: 1340 },
  { id: "RN-15", vehicleId: "VEH-04", kind: "LTFRB Franchise", provider: "LTFRB NCR", referenceNo: "CPC-2020-03318", expiryDate: "2026-05-20", amount: 16200 },
  { id: "RN-16", vehicleId: "VEH-04", kind: "Emission Test", provider: "Greenfield Emission Testing Center", referenceNo: "ETC-250818-402", expiryDate: "2026-08-18", amount: 620 },

  // VEH-05 · PLT-9034 — plate ends in 4 → April
  { id: "RN-17", vehicleId: "VEH-05", kind: "LTO Registration", provider: "LTO Cavite District Office", referenceNo: "OR-4511960", expiryDate: "2027-04-30", amount: 9240 },
  { id: "RN-18", vehicleId: "VEH-05", kind: "CTPL Insurance", provider: "Alpha Insurance", referenceNo: "CTPL-2026-889264", expiryDate: "2027-04-30", amount: 2480 },
  { id: "RN-19", vehicleId: "VEH-05", kind: "Comprehensive Insurance", provider: "Standard Insurance", referenceNo: "POL-CI-903115", expiryDate: "2026-09-01", amount: 62800 },
  { id: "RN-20", vehicleId: "VEH-05", kind: "Emission Test", provider: "Sta. Rosa Testing Center", referenceNo: "ETC-260410-517", expiryDate: "2027-04-10", amount: 780 },

  // VEH-06 · DGT-5561 — plate ends in 1 → January
  { id: "RN-21", vehicleId: "VEH-06", kind: "LTO Registration", provider: "LTO Pasig District Office", referenceNo: "OR-4522708", expiryDate: "2027-01-31", amount: 1240 },
  { id: "RN-22", vehicleId: "VEH-06", kind: "CTPL Insurance", provider: "Malayan Insurance", referenceNo: "CTPL-2026-471033", expiryDate: "2027-01-31", amount: 480 },
  { id: "RN-23", vehicleId: "VEH-06", kind: "Emission Test", provider: "Greenfield Emission Testing Center", referenceNo: "ETC-260120-661", expiryDate: "2027-01-20", amount: 350 },

  // VEH-07 · KLM-3390 — plate ends in 0 → October
  { id: "RN-24", vehicleId: "VEH-07", kind: "LTO Registration", provider: "LTO Pasig District Office", referenceNo: "OR-4530155", expiryDate: "2026-10-31", amount: 3680 },
  { id: "RN-25", vehicleId: "VEH-07", kind: "CTPL Insurance", provider: "Pioneer Insurance", referenceNo: "CTPL-2025-620577", expiryDate: "2026-06-30", amount: 1120 },
  { id: "RN-26", vehicleId: "VEH-07", kind: "Comprehensive Insurance", provider: "Pioneer Insurance", referenceNo: "POL-CI-664902", expiryDate: "2026-10-31", amount: 26900 },
  { id: "RN-27", vehicleId: "VEH-07", kind: "Emission Test", provider: "Sta. Rosa Testing Center", referenceNo: "ETC-251015-238", expiryDate: "2026-10-15", amount: 560 },

  // VEH-08 · RTS-8845 — plate ends in 5 → May
  { id: "RN-28", vehicleId: "VEH-08", kind: "LTO Registration", provider: "LTO Cavite District Office", referenceNo: "OR-4544820", expiryDate: "2027-05-31", amount: 6350 },
  { id: "RN-29", vehicleId: "VEH-08", kind: "CTPL Insurance", provider: "Alpha Insurance", referenceNo: "CTPL-2026-145886", expiryDate: "2027-05-31", amount: 1680 },
  { id: "RN-30", vehicleId: "VEH-08", kind: "Comprehensive Insurance", provider: "Standard Insurance", referenceNo: "POL-CI-712044", expiryDate: "2026-07-31", amount: 41200 },
  { id: "RN-31", vehicleId: "VEH-08", kind: "Emission Test", provider: "Greenfield Emission Testing Center", referenceNo: "ETC-260505-119", expiryDate: "2027-05-05", amount: 620 },
];

export interface RenewalRecord {
  renewal: Renewal;
  vehicle: Vehicle;
  daysToExpiry: number;
  status: ExpiryStatus;
  /** The LTO's plate-ending month — only registration is bound to it. */
  renewalMonth: string | null;
}

/** Expired first, then soonest to expire — the page is a chase list. */
export function renewalRecords(): RenewalRecord[] {
  const rows: RenewalRecord[] = [];

  for (const renewal of renewals) {
    const vehicle = vehicleById(renewal.vehicleId);
    if (!vehicle) continue;
    rows.push({
      renewal,
      vehicle,
      daysToExpiry: daysUntil(renewal.expiryDate),
      status: expiryStatus(renewal.expiryDate),
      renewalMonth:
        renewal.kind === "LTO Registration" ? plateEndingMonth(vehicle.plateNumber) : null,
    });
  }

  return rows.sort((a, b) => expiryRank(a.renewal.expiryDate) - expiryRank(b.renewal.expiryDate));
}

export const expiredRenewals: RenewalRecord[] = renewalRecords().filter(
  (r) => r.status === "expired",
);

export const expiringRenewals: RenewalRecord[] = renewalRecords().filter(
  (r) => r.status === "expiring",
);

/** What it costs to clear everything already overdue or falling due soon. */
export const renewalCostDue: number = [...expiredRenewals, ...expiringRenewals].reduce(
  (s, r) => s + r.renewal.amount,
  0,
);

export const annualRenewalCost: number = renewals.reduce((s, r) => s + r.amount, 0);

// ---------------------------------------------------------------------------
// Derived aggregates for the dashboard & reports
// ---------------------------------------------------------------------------

export function fleetStatusCounts(): Record<Vehicle["status"], number> {
  const counts: Record<Vehicle["status"], number> = { active: 0, maintenance: 0, retired: 0 };
  for (const v of vehicles) counts[v.status] += 1;
  return counts;
}

export function workOrderStatusCounts(): Record<WorkOrder["status"], number> {
  const counts: Record<WorkOrder["status"], number> = { pending: 0, ongoing: 0, completed: 0 };
  for (const w of workOrders) counts[w.status] += 1;
  return counts;
}

export interface VehicleUtilisation {
  vehicle: Vehicle;
  trips: number;
  distanceKm: number;
  fuelCost: number;
  maintenanceCost: number;
}

export function vehicleUtilisation(): VehicleUtilisation[] {
  return vehicles.map((vehicle) => ({
    vehicle,
    trips: trips.filter((t) => t.vehicleId === vehicle.id).length,
    distanceKm: trips
      .filter((t) => t.vehicleId === vehicle.id)
      .reduce((s, t) => s + t.distanceKm, 0),
    fuelCost: fuelLogs
      .filter((f) => f.vehicleId === vehicle.id)
      .reduce((s, f) => s + f.cost, 0),
    maintenanceCost: workOrdersForVehicle(vehicle.id).reduce((s, w) => s + w.cost, 0),
  }));
}
