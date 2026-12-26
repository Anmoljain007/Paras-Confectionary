import mongoose from "mongoose";
import { Address, RefreshSession, Role, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import { normalizeIndianPhone } from "../utils/phone.js";

function addressDto(address) {
  return {
    id: String(address._id),
    label: address.label,
    recipientName: address.recipientName,
    phone: address.phone,
    address: address.address,
    landmark: address.landmark,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    isDefault: address.isDefault,
  };
}

function profileDto(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email || "",
    phone: user.phone || "",
    role: user.role?.slug || "customer",
    adminId: user.adminId || undefined,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export const updateProfile = asyncHandler(async (request, response) => {
  const user = await User.findById(request.auth.user._id);
  if (!user) throw new ApiError(404, "USER_NOT_FOUND", "The account was not found.");
  const phone = normalizeIndianPhone(request.body.phone);
  if (!phone) throw new ApiError(400, "INVALID_PHONE", "Enter a valid Indian mobile number.");
  user.name = request.body.name;
  user.email = request.body.email;
  user.phone = phone;
  await user.save();
  user.role = request.auth.user.role;
  sendData(response, { user: profileDto(user) });
});

export const listAddresses = asyncHandler(async (request, response) => {
  const addresses = await Address.find({ user: request.auth.user._id }).sort({ isDefault: -1, createdAt: 1 }).lean();
  sendData(response, { addresses: addresses.map(addressDto) });
});

export const createAddress = asyncHandler(async (request, response) => {
  const phone = normalizeIndianPhone(request.body.phone);
  if (!phone) throw new ApiError(400, "INVALID_PHONE", "Enter a valid Indian mobile number.");
  const session = await mongoose.startSession();
  let address;
  try {
    await session.withTransaction(async () => {
      const hasAddress = await Address.exists({ user: request.auth.user._id }).session(session);
      const isDefault = request.body.isDefault || !hasAddress;
      if (isDefault) {
        await Address.updateMany({ user: request.auth.user._id, isDefault: true }, { $set: { isDefault: false } }, { session });
      }
      [address] = await Address.create([{
        ...request.body,
        phone,
        user: request.auth.user._id,
        isDefault,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  sendData(response, { address: addressDto(address) }, 201);
});

export const updateAddress = asyncHandler(async (request, response) => {
  if (!mongoose.Types.ObjectId.isValid(request.params.id)) throw new ApiError(404, "ADDRESS_NOT_FOUND", "The address was not found.");
  const session = await mongoose.startSession();
  let address;
  try {
    await session.withTransaction(async () => {
      address = await Address.findOne({ _id: request.params.id, user: request.auth.user._id }).session(session);
      if (!address) throw new ApiError(404, "ADDRESS_NOT_FOUND", "The address was not found.");
      const changes = { ...request.body };
      if (changes.phone !== undefined) {
        changes.phone = normalizeIndianPhone(changes.phone);
        if (!changes.phone) throw new ApiError(400, "INVALID_PHONE", "Enter a valid Indian mobile number.");
      }
      if (changes.isDefault) {
        await Address.updateMany({ user: request.auth.user._id, _id: { $ne: address._id } }, { $set: { isDefault: false } }, { session });
      }
      Object.assign(address, changes);
      await address.save({ session });
      if (changes.isDefault === false) {
        const hasDefault = await Address.exists({ user: request.auth.user._id, isDefault: true }).session(session);
        if (!hasDefault) {
          const next = await Address.findOne({ user: request.auth.user._id }).sort({ createdAt: 1 }).session(session);
          if (next) {
            next.isDefault = true;
            await next.save({ session });
          }
        }
      }
    });
  } finally {
    await session.endSession();
  }
  sendData(response, { address: addressDto(address) });
});

export const deleteAddress = asyncHandler(async (request, response) => {
  if (!mongoose.Types.ObjectId.isValid(request.params.id)) throw new ApiError(404, "ADDRESS_NOT_FOUND", "The address was not found.");
  const session = await mongoose.startSession();
  let wasDefault = false;
  try {
    await session.withTransaction(async () => {
      const address = await Address.findOne({ _id: request.params.id, user: request.auth.user._id }).session(session);
      if (!address) throw new ApiError(404, "ADDRESS_NOT_FOUND", "The address was not found.");
      wasDefault = address.isDefault;
      await address.deleteOne({ session });
      if (wasDefault) {
        const next = await Address.findOne({ user: request.auth.user._id }).sort({ createdAt: 1 }).session(session);
        if (next) {
          next.isDefault = true;
          await next.save({ session });
        }
      }
    });
  } finally {
    await session.endSession();
  }
  sendData(response, { deleted: true });
});

export const listUsers = asyncHandler(async (request, response) => {
  const [customerRole, rows, total] = await Promise.all([
    Role.findOne({ slug: "customer" }).select("_id"),
    User.find(request.query.includeInactive === "true" ? {} : { isActive: true })
      .populate("role", "slug name")
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    User.countDocuments(request.query.includeInactive === "true" ? {} : { isActive: true }),
  ]);
  sendData(response, {
    users: rows.map((user) => ({
      ...profileDto(user),
      role: user.role?.slug || "customer",
      customer: customerRole && String(user.role?._id) === String(customerRole._id),
    })),
    total,
  });
});

export const updateUserStatus = asyncHandler(async (request, response) => {
  if (!mongoose.Types.ObjectId.isValid(request.params.id)) throw new ApiError(404, "USER_NOT_FOUND", "The account was not found.");
  if (String(request.params.id) === String(request.auth.user._id) && !request.body.isActive) {
    throw new ApiError(400, "CANNOT_DISABLE_SELF", "You cannot deactivate your own administrator account.");
  }
  const user = await User.findByIdAndUpdate(request.params.id, { $set: { isActive: request.body.isActive } }, { returnDocument: "after" }).populate("role");
  if (!user) throw new ApiError(404, "USER_NOT_FOUND", "The account was not found.");
  if (!user.isActive) await RefreshSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  sendData(response, { user: profileDto(user) });
});
