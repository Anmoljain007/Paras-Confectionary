import { Router } from "express";
import {
  cancelCustomerReservation,
  createReservationForCustomer,
  getAvailability,
  getReservations,
} from "../controllers/reservationController.js";
import { optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { availabilityQuerySchema, reservationSchema } from "../validators/reservationValidators.js";

const router = Router();
router.get("/availability", validate(availabilityQuerySchema, "query"), getAvailability);
router.get("/", optionalAuth, getReservations);
router.post("/", optionalAuth, validate(reservationSchema), createReservationForCustomer);
router.delete("/:id", optionalAuth, cancelCustomerReservation);

export default router;
