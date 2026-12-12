import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

import { connect, closeDatabase, clearDatabase } from './setup/db.js';

const secureUrl = 'https://res.cloudinary.com/demo/image/upload/v1/legacy-photo.png';
const uploadBufferMock = jest.fn(async () => ({
  secure_url: secureUrl,
  public_id: 'toptel-skill-academy/legacy-photo',
}));

jest.unstable_mockModule('../utils/cloudinaryUpload.js', () => ({
  uploadBuffer: uploadBufferMock,
  assertSafeCloudinaryParam: (name, value) => value,
  destroyCloudinaryAsset: jest.fn(async () => true),
}));

let app;
let User;
let Student;
let Lead;
let Course;
let Batch;

beforeAll(async () => {
  process.env.JWT_SECRET = 'testsecret';
  await connect();
  ({ default: app } = await import('../server.js'));
  ({ default: User } = await import('../models/User.js'));
  ({ default: Student } = await import('../models/Student.js'));
  ({ default: Lead } = await import('../models/Lead.js'));
  ({ default: Course } = await import('../models/Course.js'));
  ({ default: Batch } = await import('../models/Batch.js'));
});

afterEach(async () => {
  uploadBufferMock.mockClear();
  await clearDatabase();
});

afterAll(async () => await closeDatabase());

const adminToken = (admin) =>
  jwt.sign({ userId: admin._id, role: 'admin', name: 'Admin' }, 'testsecret', { expiresIn: '1h' });

const createAdmin = () =>
  new User({
    name: 'Admin',
    email: `admin-${Date.now()}-${Math.random()}@example.com`,
    password: 'password123',
    role: 'admin',
  }).save();

describe('CRM lead edit', () => {
  it('persists email and all editable fields when WhatsApp is blank and course is cleared', async () => {
    const admin = await createAdmin();
    const lead = await Lead.create({
      name: 'Old Name',
      mobile: '9876543210',
      whatsapp: '9876543211',
      email: 'old@example.com',
      source: 'Website',
    });

    const res = await request(app)
      .put(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${adminToken(admin)}`)
      .send({
        name: 'New Name',
        mobile: '9876543210',
        whatsapp: '',
        email: 'new@example.com',
        gender: 'Male',
        education: 'B.Com',
        city: 'Mumbai',
        courseInterested: '',
        assignedCounselor: 'Ravi',
        notes: 'Updated notes',
        status: 'Contacted',
      });

    expect(res.statusCode).toBe(200);

    const updated = await Lead.findById(lead._id);
    expect(updated.email).toBe('new@example.com');
    expect(updated.whatsapp).toBeUndefined();
    expect(updated.courseInterested).toBeUndefined();
    expect(updated.gender).toBe('Male');
    expect(updated.education).toBe('B.Com');
    expect(updated.city).toBe('Mumbai');
    expect(updated.assignedCounselor).toBe('Ravi');
    expect(updated.status).toBe('Contacted');
  });

  it('rejects an invalid email without changing the lead', async () => {
    const admin = await createAdmin();
    const lead = await Lead.create({
      name: 'Lead',
      mobile: '9876543212',
      email: 'keep@example.com',
      source: 'Website',
    });

    const res = await request(app)
      .put(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${adminToken(admin)}`)
      .send({ email: 'not-an-email' });

    expect(res.statusCode).toBe(400);
    const unchanged = await Lead.findById(lead._id);
    expect(unchanged.email).toBe('keep@example.com');
  });
});

describe('Password reset', () => {
  const createStudentAccount = async () => {
    const user = await new User({
      name: 'Riya Student',
      email: 'tsa-2025-001@toptel.com',
      password: 'oldpassword',
      role: 'student',
    }).save();

    const course = await Course.create({
      name: 'Course',
      duration: { value: 1, unit: 'months' },
      totalFee: 1000,
    });
    const batch = await Batch.create({
      name: 'Batch',
      courseId: course._id,
      startDate: new Date(),
      maxCapacity: 10,
    });
    const student = await Student.create({
      userId: user._id,
      studentId: 'TSA-2025-001',
      name: 'Riya Student',
      mobile: '9876543210',
      email: 'riya.personal@example.com',
      courseId: course._id,
      batchId: batch._id,
    });

    return { user, student };
  };

  it('accepts a Student ID and issues a reset token', async () => {
    const { user } = await createStudentAccount();

    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ identifier: 'TSA-2025-001' });

    expect(res.statusCode).toBe(200);

    const updated = await User.findById(user._id).select(
      '+resetPasswordToken +lastPasswordResetRequestAt'
    );
    expect(updated.resetPasswordToken).toBeTruthy();
    expect(updated.lastPasswordResetRequestAt).toBeTruthy();
  });

  it('resets the password with a valid token and blocks reuse', async () => {
    const { user } = await createStudentAccount();
    const rawToken = 'known-reset-token';
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();

    let res = await request(app)
      .get(`/api/auth/reset-password/${rawToken}/validate`);
    expect(res.statusCode).toBe(200);

    res = await request(app)
      .post(`/api/auth/reset-password/${rawToken}`)
      .send({ password: 'brandnewpass' });
    expect(res.statusCode).toBe(200);

    const updated = await User.findById(user._id).select('+resetPasswordToken');
    expect(updated.resetPasswordToken).toBeUndefined();
    expect(updated.passwordChangedAt).toBeTruthy();

    res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'riya.personal@example.com', password: 'brandnewpass' });
    expect(res.statusCode).toBe(200);

    res = await request(app)
      .post(`/api/auth/reset-password/${rawToken}`)
      .send({ password: 'anotherpass' });
    expect(res.statusCode).toBe(400);
  });

  it('never exposes reset token fields through /auth/me', async () => {
    const { user } = await createStudentAccount();
    const token = jwt.sign({ userId: user._id, role: 'student' }, 'testsecret', {
      expiresIn: '1h',
    });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.resetPasswordToken).toBeUndefined();
    expect(res.body.data.resetPasswordExpire).toBeUndefined();
  });

  it('syncs User.email when an admin edits Student.email', async () => {
    const admin = await createAdmin();
    const { user, student } = await createStudentAccount();

    const res = await request(app)
      .put(`/api/students/${student._id}`)
      .set('Authorization', `Bearer ${adminToken(admin)}`)
      .send({ email: 'riya.new@example.com' });

    expect(res.statusCode).toBe(200);

    const synced = await User.findById(user._id);
    expect(synced.email).toBe('riya.new@example.com');
  });
});

describe('Student profile photo', () => {
  it('keeps legacy Photo document uploads in sync with the avatar', async () => {
    const admin = await createAdmin();
    const user = await new User({
      name: 'Photo Student',
      email: 'photo.student@example.com',
      password: 'password123',
      role: 'student',
    }).save();
    const course = await Course.create({
      name: 'Course',
      duration: { value: 1, unit: 'months' },
      totalFee: 1000,
    });
    const batch = await Batch.create({
      name: 'Batch',
      courseId: course._id,
      startDate: new Date(),
      maxCapacity: 10,
    });
    const student = await Student.create({
      userId: user._id,
      name: 'Photo Student',
      mobile: '9876543210',
      email: 'photo.student@example.com',
      courseId: course._id,
      batchId: batch._id,
    });

    const PNG_1X1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );

    const res = await request(app)
      .post(`/api/students/${student._id}/documents`)
      .set('Authorization', `Bearer ${adminToken(admin)}`)
      .field('docType', 'Photo')
      .attach('document', PNG_1X1, { filename: 'photo.png', contentType: 'image/png' });

    expect(res.statusCode).toBe(200);

    const updatedStudent = await Student.findById(student._id);
    const updatedUser = await User.findById(user._id);
    expect(updatedStudent.photo).toBe(secureUrl);
    expect(updatedStudent.photoPublicId).toBe('toptel-skill-academy/legacy-photo');
    expect(updatedUser.photo).toBe(secureUrl);
  });
});
