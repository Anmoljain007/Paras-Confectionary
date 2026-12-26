import mongoose from "mongoose";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import { issueGuestSession, readGuestSession } from "../middleware/auth.js";
import { Reservation } from "../models/index.js";
import { cancelReservation, createReservation, findAvailableTables, reservationToDto } from "../services/reservationService.js";
import { normalizeIndianPhone } from "../utils/phone.js";

export const getAvailability = asyncHandler(async (request, response) => {
  const tables = await findAvailableTables(request.validatedQuery);
  sendData(response, { tables: tables.map((table) => ({ number: table.number, capacity: table.capacity })) });
});

export const getReservations = asyncHandler(async (request, response) => {
  const isAdmin = request.auth?.role === "admin";
  const guestSessionId = readGuestSession(request);
  const query = isAdmin
    ? {}
    : request.auth?.user
      ? { user: request.auth.user._id }
      : guestSessionId ? { guestSessionId } : { _id: null };
  const rows = await Reservation.find(query)
    .sort({ startsAt: -1 })
    .limit(100)
    .populate("table", "number")
    .lean();
  sendData(response, { reservations: rows.map(reservationToDto) });
});

export const createReservationForCustomer = asyncHandler(async (request, response) => {
  const user = request.auth?.user;
  const guestSessionId = readGuestSession(request) || (!user ? issueGuestSession(response) : null);
  const inputCustomer = request.body.customer || {};
  const phone = normalizeIndianPhone(inputCustomer.phone || user?.phone);
  const customer = {
    name: inputCustomer.name || user?.name,
    phone,
  };
  if (!customer.name || !customer.phone) throw new ApiError(400, "CUSTOMER_DETAILS_REQUIRED", "Provide your name and a valid mobile number to reserve a table.");

  const session = await mongoose.startSession();
  let reservation;
  try {
    await session.withTransaction(async () => {
      const result = await createReservation({
        ...request.body,
        customer,
        userId: user?._id || null,
        guestSessionId: user ? null : guestSessionId,
        session,
      });
      reservation = result.reservation;
    });
  } finally {
    await session.endSession();
  }
  await reservation.populate("table", "number");
  sendData(response, { reservation: reservationToDto(reservation) }, 201);
});

export const cancelCustomerReservation = asyncHandler(async (request, response) => {
  if (!mongoose.Types.ObjectId.isValid(request.params.id)) throw new ApiError(404, "RESERVATION_NOT_FOUND", "The requested reservation was not found.");
  const session = await mongoose.startSession();
  let reservation;
  try {
    await session.withTransaction(async () => {
      const current = await Reservation.findById(request.params.id).session(session);
      if (!current) throw new ApiError(404, "RESERVATION_NOT_FOUND", "The requested reservation was not found.");
      const isAdmin = request.auth?.role === "admin";
      const isOwner = request.auth?.user && String(current.user) === String(request.auth.user._id);
      const guestSessionId = readGuestSession(request);
      const isGuestOwner = !current.user && guestSessionId && current.guestSessionId === guestSessionId;
      if (!isAdmin && !isOwner && !isGuestOwner) throw new ApiError(404, "RESERVATION_NOT_FOUND", "The requested reservation was not found.");
      if (current.order) throw new ApiError(409, "ORDER_CANCELLATION_REQUIRED", "Cancel the dine-in order to release its table and restore its items.");
      reservation = await cancelReservation(current._id, session);
      if (!reservation) throw new ApiError(409, "RESERVATION_ALREADY_CANCELLED", "This reservation is no longer active.");
    });
  } finally {
    await session.endSession();
  }
  await reservation.populate("table", "number");
  sendData(response, { reservation: reservationToDto(reservation) });
});
