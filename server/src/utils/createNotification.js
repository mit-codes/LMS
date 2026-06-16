import Notification from '../models/Notification.js';
import User from '../models/User.js';

export async function notifyUser(userId, { title, message, type = 'system', link = '' }) {
  return Notification.create({ userId, title, message, type, link });
}

export async function notifyAdmins({ title, message, type = 'system', link = '' }) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  if (admins.length === 0) return [];
  const notifications = admins.map(a => ({
    userId: a._id, title, message, type, link,
  }));
  return Notification.insertMany(notifications);
}

export async function notifyStudent(studentUserId, { title, message, type = 'system', link = '' }) {
  if (!studentUserId) return null;
  return notifyUser(studentUserId, { title, message, type, link });
}
