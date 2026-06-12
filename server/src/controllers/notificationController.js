const asyncHandler = require("express-async-handler");
const Notification = require("../models/Notification");
const { successResponse, errorResponse, listResponse } = require("../utils/apiResponse");

const getMyNotifications = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, unreadOnly } = req.query;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const filter = { userId: req.user._id };
  if (unreadOnly === "true") filter.isRead = false;

  const [total, notifications] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
  ]);

  return listResponse(res, "Notifications fetched successfully", notifications, total, pageNum, limitNum);
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ userId: req.user._id, isRead: false });
  return successResponse(res, "Unread count fetched", { count });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    return errorResponse(res, "Notification not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Notification marked as read", notification);
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { isRead: true }
  );

  return successResponse(res, "All notifications marked as read");
});

const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!notification) {
    return errorResponse(res, "Notification not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Notification deleted successfully");
});

module.exports = {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
