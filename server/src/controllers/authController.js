import crypto  from 'crypto';
import jwt  from 'jsonwebtoken';
import asyncHandler  from 'express-async-handler';
import User  from '../models/User.js';
import Student from '../models/Student.js';
import { cloudinary } from '../config/cloudinary.js';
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

  // If not found by email, try to find by studentId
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
  await user.save();

  return successResponse(res, "Password changed successfully");
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return errorResponse(res, "Please provide your email address", "VALIDATION_ERROR", 400);
  }

  const normalizedEmail = email.toLowerCase();

  // Check User collection first (admins, staff)
  let user = await User.findOne({ email: normalizedEmail });

  // If not found in User, check Student collection (students have separate email field)
  if (!user) {
    const student = await Student.findOne({ email: normalizedEmail }).populate('userId');
    if (student && student.userId) {
      user = student.userId;
    }
  }

  // Always return generic message to prevent email enumeration
  if (!user) {
    return successResponse(res, "If an account with that email exists, a reset link has been sent");
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/reset-password/${resetToken}`;

  await sendPasswordResetEmail(user.email, resetUrl, user.name);

  return successResponse(res, "If an account with that email exists, a reset link has been sent");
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
  });

  if (!user) {
    return errorResponse(res, "Invalid or expired reset token", "INVALID_TOKEN", 400);
  }

  user.password = password;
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

export { loginUser, getMe, changePassword, forgotPassword, resetPassword, updateProfilePhoto, testEmail };

const updateProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return errorResponse(res, "No file uploaded", "VALIDATION_ERROR", 400);
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return errorResponse(res, "User not found", "NOT_FOUND", 404);
  }

  // Upload to Cloudinary
  let photoUrl;
  try {
    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "toptel-profiles", resource_type: "image", public_id: `user-${user._id}` },
          (err, result) => {
            if (err) reject(err);
            else resolve(result);
          }
        )
        .end(req.file.buffer);
    });
    photoUrl = uploadResult.secure_url;
  } catch (error) {
    console.error("Profile photo upload failed:", error.message);
    return errorResponse(res, "Photo upload failed", "UPLOAD_ERROR", 500);
  }

  // Update user photo
  user.photo = photoUrl;
  await user.save();

  // Also update student photo if user is a student
  if (user.studentRef) {
    await Student.findByIdAndUpdate(user.studentRef, { photo: photoUrl });
  }

  return successResponse(res, "Profile photo updated successfully", { photo: photoUrl });
});