import { ApiError } from "../utils/apiError.js";
import { Reservation, Table, TableSlot } from "../models/index.js";

const HALF_HOUR_MS = 30 * 60 * 1000;
const DINE_IN_DURATION_MS = 90 * 60 * 1000;
const IST_OFFSET_MINUTES = 330;

export function parseIndiaDateTime(dateLabel, timeLabel) {
  const dateMatch = String(dateLabel || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = String(timeLabel || "").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!dateMatch || !timeMatch) throw new ApiError(400, "INVALID_VISIT_TIME", "Choose a valid visit date and time.");

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const minute = Number(timeMatch[2]);
  let hour = Number(timeMatch[1]) % 12;
  if (timeMatch[3].toUpperCase() === "PM") hour += 12;
  if (month < 1 || month > 12 || minute > 59 || hour > 23) throw new ApiError(400, "INVALID_VISIT_TIME", "Choose a valid visit date and time.");
  const localCheck = new Date(Date.UTC(year, month - 1, day));
  if (localCheck.getUTCFullYear() !== year || localCheck.getUTCMonth() !== month - 1 || localCheck.getUTCDate() !== day) {
    throw new ApiError(400, "INVALID_VISIT_DATE", "Choose a valid visit date.");
  }

  const utcTime = Date.UTC(year, month - 1, day, hour, minute) - IST_OFFSET_MINUTES * 60_000;
  const startsAt = new Date(utcTime);
  if (startsAt.getTime() <= Date.now()) throw new ApiError(400, "VISIT_TIME_IN_PAST", "Choose a future arrival time.");
  if (hour < 10 || hour > 20 || (hour === 20 && minute > 0)) {
    throw new ApiError(400, "OUTSIDE_BUSINESS_HOURS", "Choose a visit time between 10:00 AM and 8:00 PM.");
  }
  return startsAt;
}

export function reservationSlotKeys(startsAt, durationMs = DINE_IN_DURATION_MS) {
  const firstBucket = Math.floor(startsAt.getTime() / HALF_HOUR_MS);
  const lastBucket = Math.ceil((startsAt.getTime() + durationMs) / HALF_HOUR_MS);
  return Array.from({ length: lastBucket - firstBucket }, (_, index) => new Date((firstBucket + index) * HALF_HOUR_MS).toISOString());
}

export async function findAvailableTables({ visitDate, visitTime, guests = 2 }) {
  const startsAt = parseIndiaDateTime(visitDate, visitTime);
  const slotKeys = reservationSlotKeys(startsAt);
  const tables = await Table.find({ isActive: true, capacity: { $gte: guests } }).sort({ number: 1 }).lean();
  if (!tables.length) return [];
  const busyRows = await TableSlot.find({
    table: { $in: tables.map((table) => table._id) },
    slotKey: { $in: slotKeys },
  }).select("table").lean();
  const busy = new Set(busyRows.map((row) => String(row.table)));
  return tables.filter((table) => !busy.has(String(table._id)));
}

export async function createReservation({
  tableNumber,
  guests,
  visitDate,
  visitTime,
  customer,
  userId = null,
  guestSessionId = null,
  orderId = null,
  session,
}) {
  const table = await Table.findOne({ number: tableNumber, isActive: true }).session(session);
  if (!table) throw new ApiError(409, "TABLE_UNAVAILABLE", "That table is not available. Choose another table.");
  if (guests > table.capacity) throw new ApiError(400, "TABLE_CAPACITY_EXCEEDED", "Choose a table that can accommodate your guests.");

  const startsAt = parseIndiaDateTime(visitDate, visitTime);
  const endsAt = new Date(startsAt.getTime() + DINE_IN_DURATION_MS);
  const reservation = await Reservation.create([{
    table: table._id,
    order: orderId,
    user: userId,
    guestSessionId,
    customer,
    guests,
    visitDate,
    visitTime: formatVisitTime(visitTime),
    startsAt,
    endsAt,
  }], { session }).then(([created]) => created);

  const slots = reservationSlotKeys(startsAt).map((slotKey) => ({
    table: table._id,
    slotKey,
    reservation: reservation._id,
  }));
  try {
    await TableSlot.create(slots, { session, ordered: true });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, "RESERVATION_CONFLICT", "That table was just booked for this time. Choose another table.");
    }
    throw error;
  }
  return { reservation, table };
}

export async function cancelReservation(reservationId, session) {
  const reservation = await Reservation.findOneAndUpdate(
    { _id: reservationId, status: "CONFIRMED" },
    { $set: { status: "CANCELLED" } },
    { returnDocument: "after", session },
  );
  if (reservation) await TableSlot.deleteMany({ reservation: reservation._id }, { session });
  return reservation;
}

function formatVisitTime(value) {
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return value;
  return `${match[1].padStart(2, "0")}:${match[2]} ${match[3].toUpperCase()}`;
}

export function reservationToDto(reservation) {
  return {
    id: String(reservation._id),
    tableNumber: reservation.table?.number || reservation.tableNumber,
    guests: reservation.guests,
    visitDate: reservation.visitDate,
    visitTime: reservation.visitTime,
    startsAt: reservation.startsAt,
    endsAt: reservation.endsAt,
    status: reservation.status,
    customer: reservation.customer,
  };
}
