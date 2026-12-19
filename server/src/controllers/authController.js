import crypto  from 'crypto';
import jwt  from 'jsonwebtoken';
import asyncHandler  from 'express-async-handler';
import User  from '../models/User.js';
import Student from '../models/Student.js';
import { uploadBuffer, destroyCloudinaryAsset } from '../utils/cloudinaryUpload.js';
import { successResponse, errorResponse }  from '../utils/apiResponse.js';
import { sendPasswordResetEmail }  from '../utils/email.js';

const generateToken = (userId, role, name) => {
  return jwt.sign({ userId, role, name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "30d",
  });
};

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return errorResponse(res, "Please provide email and password", "VALIDATION_ERROR", 400);
  }

  // First try to find by email
  let user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  // If not found by email, check the student profile email (legacy accounts can
  // have a placeholder User.email while Student.email is the real inbox).
  if (!user) {
    const studentByEmail = await Student.findOne({ email: email.toLowerCase() });
    if (studentByEmail?.userId) {
      user = await User.findById(studentByEmail.userId).select("+password");
    }
  }

  // If still not found, try to find by studentId
  if (!user) {
    // Check if the input looks like a student ID (e.g., TSA-2025-001)
    const student = await Student.findOne({ studentId: email });
    if (student && student.userId) {
      user = await User.findById(student.userId).select("+password");
    }
  }

  if (!user) {
    return errorResponse(res, "Invalid credentials", "AUTH_ERROR", 401);
  }

  if (!user.isActive) {
    return errorResponse(res, "Account is deactivated", "ACCOUNT_DEACTIVATED", 403);
  }

  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    return errorResponse(res, "Invalid credentials", "AUTH_ERROR", 401);
  }

  await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

  const token = generateToken(user._id, user.role, user.name);

  return successResponse(res, "Login successful", {
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      studentRef: user.studentRef,
      photo: user.photo || null,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select("-password")
    .populate("studentRef", "studentId admissionNumber status photo");

  return successResponse(res, "User profile fetched", user);
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return errorResponse(res, "Please provide current and new password", "VALIDATION_ERROR", 400);
  }

  if (newPassword.length < 8) {
    return errorResponse(res, "New password must be at least 8 characters", "VALIDATION_ERROR", 400);
  }

  const user = await User.findById(req.user._id).select("+password");

  const isMatch = await user.comparePassword(currentPassword);

  if (!isMatch) {
    return errorResponse(res, "Current password is incorrect", "AUTH_ERROR", 401);
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return successResponse(res, "Password changed successfully");
});

const PLACEHOLDER_EMAIL_DOMAIN = '@toptel.com';

const isPlaceholderEmail = (value) =>
  typeof value === 'string' && value.trim().toLowerCase().endsWith(PLACEHOLDER_EMAIL_DOMAIN);

const isLocalUrl = (value) => /localhost|127\.0\.0\.1/i.test(value || '');

const getClientUrl = (req) => {
  const configured = (process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');

  // The browser tells us the real frontend origin. Prefer it when CLIENT_URL is
  // still a localhost value, so a misconfigured deploy does not email broken links.
  const originHeader = (req?.get?.('origin') || '').trim().replace(/\/+$/, '');
  const refererOrigin = (() => {
    try {
      return req?.get?.('referer') ? new URL(req.get('referer')).origin : '';
    } catch {
      return '';
    }
  })();
  const requestOrigin = originHeader || refererOrigin;

  if (configured && !(isLocalUrl(configured) && requestOrigin && !isLocalUrl(requestOrigin))) {
    return configured;
  }
  if (requestOrigin && !isLocalUrl(requestOrigin)) {
    return requestOrigin;
  }
  if (process.env.NODE_ENV === 'production') return null;
  return configured || 'http://localhost:5173';
};

/**
 * Resolve a login identity (email or Student ID) to its User and Student.
 * Student.email is checked before Student ID so a real inbox is preferred.
 */
const resolveAccount = async (identifier) => {
  const trimmed = String(identifier || '').trim();
  const lower = trimmed.toLowerCase();

  let user = await User.findOne({ email: lower });
  let student = null;

  if (!user) {
    student = await Student.findOne({ email: lower });
    if (student?.userId) user = await User.findById(student.userId);
  }

  if (!user) {
    student = await Student.findOne({ studentId: trimmed })
      || await Student.findOne({ studentId: trimmed.toUpperCase() });
    if (student?.userId) user = await User.findById(student.userId);
  }

  if (user && !student && user.studentRef) {
    student = await Student.findById(user.studentRef);
  }

  return { user, student };
};

const forgotPassword = asyncHandler(async (req, res) => {
  const input = req.body.identifier || req.body.email;
  const identifier = typeof input === "string" ? input.trim() : "";

  if (!identifier) {
    return errorResponse(res, "Please provide your email or Student ID", "VALIDATION_ERROR", 400);
  }

  const genericMessage = "If an account with that email or Student ID exists, a reset link has been sent";

  const unregisteredMessage = identifier.includes("@")
    ? "This email is not registered for portal access."
    : "This Student ID is not registered for portal access.";
  const { user, student } = await resolveAccount(identifier);

  if (!user) {
    return errorResponse(res, unregisteredMessage, "ACCOUNT_NOT_REGISTERED", 404);
  }

  // Rate limit repeated requests per account (60 seconds).
  const freshUser = await User.findById(user._id).select('+lastPasswordResetRequestAt');
  if (!freshUser) {
    return errorResponse(res, unregisteredMessage, "ACCOUNT_NOT_REGISTERED", 404);
  }
  if (
    freshUser?.lastPasswordResetRequestAt &&
    Date.now() - freshUser.lastPasswordResetRequestAt.getTime() < 60 * 1000
  ) {
    return successResponse(res, genericMessage);
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  freshUser.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  freshUser.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
  freshUser.lastPasswordResetRequestAt = new Date();
  await freshUser.save();

  const clientUrl = getClientUrl(req);
  if (!clientUrl) {
    console.error('[FORGOT PASSWORD] CLIENT_URL is not configured; cannot build a reset link');
    return successResponse(res, genericMessage);
  }

  // Prefer the student's real inbox over the internal placeholder address.
  const deliveryEmail = [
    student?.email,
    freshUser.email,
  ].find((candidate) => candidate && !isPlaceholderEmail(candidate));

  if (!deliveryEmail) {
    console.error(
      `[FORGOT PASSWORD] No deliverable email for user ${freshUser._id}; ` +
      'the account only has an internal placeholder address. Reset link not sent.'
    );
    return successResponse(res, genericMessage);
  }

  const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

  try {
    await sendPasswordResetEmail(deliveryEmail, resetUrl, freshUser.name);
  } catch (error) {
    // Keep delivery failure details in the server logs.
    console.error(`[FORGOT PASSWORD] Failed to send reset email to ${deliveryEmail}:`, error.message);
    return successResponse(res, genericMessage);
  }

  return successResponse(res, "A password reset link has been sent to your registered email.");
});

const validateResetToken = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('_id');

  if (!user) {
    return errorResponse(res, "Invalid or expired reset token", "INVALID_TOKEN", 400);
  }

  return successResponse(res, "Reset token is valid", { valid: true });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 8) {
    return errorResponse(res, "Password must be at least 8 characters", "VALIDATION_ERROR", 400);
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpire');

  if (!user) {
    return errorResponse(res, "Invalid or expired reset token", "INVALID_TOKEN", 400);
  }

  user.password = password;
  user.passwordChangedAt = new Date();
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return successResponse(res, "Password reset successful. You can now log in with your new password.");
});

const testEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const testEmailAddr = email || process.env.SMTP_USER;

  if (!testEmailAddr) {
    return errorResponse(res, "Provide email in body or configure SMTP_USER", "VALIDATION_ERROR", 400);
  }

  try {
    const result = await sendPasswordResetEmail(testEmailAddr, 'http://localhost:5173/reset-password/test-token', 'Test User');
    return successResponse(res, 'Test email sent', { result, devMode: result.devMode });
  } catch (error) {
    return errorResponse(res, error.message, 'EMAIL_ERROR', 500);
  }
});

export { loginUser, getMe, changePassword, forgotPassword, validateResetToken, resetPassword, updateProfilePhoto, testEmail };

const updateProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return errorResponse(res, "No file uploaded", "VALIDATION_ERROR", 400);
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return errorResponse(res, "User not found", "NOT_FOUND", 404);
  }

  // Upload to Cloudinary
  let uploadResult;
  try {
    uploadResult = await uploadBuffer(req.file.buffer, {
      folder: "toptel-profiles",
      resource_type: "image",
      public_id: `user-${user._id}-${Date.now()}`,
      invalidate: true,
    });
  } catch (error) {
    console.error("Profile photo upload failed:", error.message);
    return errorResponse(res, "Photo upload failed", "UPLOAD_ERROR", 500);
  }

  const previousPublicId = user.photoPublicId;
  const previousPhoto = user.photo;

  try {
    // Update user photo
    user.photo = uploadResult.secure_url;
    user.photoPublicId = uploadResult.public_id;
    await user.save();

    // Also update student photo if user is a student
    if (user.studentRef) {
      await Student.findByIdAndUpdate(user.studentRef, {
        photo: uploadResult.secure_url,
        photoPublicId: uploadResult.public_id,
      });
    }
  } catch (error) {
    user.photo = previousPhoto;
    user.photoPublicId = previousPublicId;
    await destroyCloudinaryAsset(uploadResult.public_id, "image");
    console.error("Profile photo save failed:", error.message);
    return errorResponse(res, "Photo upload failed", "UPLOAD_ERROR", 500);
  }

  if (previousPublicId && previousPublicId !== uploadResult.public_id) {
    await destroyCloudinaryAsset(previousPublicId, "image");
  }

  return successResponse(res, "Profile photo updated successfully", {
    photo: user.photo,
    photoPublicId: user.photoPublicId,
  });
});
