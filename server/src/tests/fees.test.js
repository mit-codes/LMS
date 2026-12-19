import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../server.js';
import { connect, closeDatabase, clearDatabase } from './setup/db.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Course from '../models/Course.js';
import Batch from '../models/Batch.js';
import FeeStructure from '../models/FeeStructure.js';
import Installment from '../models/Installment.js';
import Payment from '../models/Payment.js';
import { cloudinary } from '../config/cloudinary.js';
import jwt from 'jsonwebtoken';

beforeAll(async () => await connect());
afterEach(async () => {
  jest.restoreAllMocks();
  await clearDatabase();
});
afterAll(async () => await closeDatabase());

const generateAdminToken = (userId) => {
  return jwt.sign({ userId, role: 'admin', name: 'Admin' }, process.env.JWT_SECRET || 'testsecret', {
    expiresIn: '1h',
  });
};

describe('Fees API Endpoints', () => {
  let token;
  
  beforeEach(async () => {
    process.env.JWT_SECRET = 'testsecret';
    const admin = new User({
      name: 'Admin User',
      email: 'admin@toptel.com',
      password: 'password123',
      role: 'admin',
    });
    await admin.save();
    token = generateAdminToken(admin._id);
  });

  it('should list pending installments', async () => {
    const res = await request(app)
      .get('/api/fees/pending')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('opens the first payable installment and prevents skipping it', async () => {
    const course = await Course.create({
      name: 'Test Course', duration: { value: 1 }, totalFee: 3000,
    });
    const batch = await Batch.create({
      name: 'Test Batch', courseId: course._id, startDate: new Date(), maxCapacity: 10,
    });
    const user = await User.create({
      name: 'Test Student', email: 'student@example.com', password: 'password123', role: 'student',
    });
    const student = await Student.create({
      name: user.name, userId: user._id, studentId: 'TSA-2025-001', mobile: '9876543210',
      courseId: course._id, batchId: batch._id,
    });
    const studentId = student._id.toString();
    const fees = await FeeStructure.create({
      studentId, courseId: course._id, totalFee: 3000, netPayable: 2500, discount: 500, totalInstallments: 4,
    });
    const [firstPayable, nextPayable] = await Installment.insertMany([
      { installmentNumber: 2, amount: 1000, status: 'Overdue', dueDate: new Date(Date.now() - 86400000) },
      { installmentNumber: 4, amount: 1500, status: 'Pending', dueDate: new Date(Date.now() + 86400000) },
      { installmentNumber: 1, amount: 500, status: 'Waived', dueDate: new Date(Date.now() - 172800000) },
      { installmentNumber: 3, amount: 0, status: 'Pending', dueDate: new Date() },
    ].map(installment => ({ ...installment, studentId, feeStructureId: fees._id })));

    const upload = jest.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation((options, callback) => ({
      end: () => callback(null, { public_id: options.public_id, version: 1 }),
    }));
    const lookupPayment = () => request(app)
      .get(`/api/fees/student/${studentId}/payment-installment`)
      .set('Authorization', `Bearer ${token}`);
    const record = (installment) => request(app)
      .post('/api/fees/payment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        studentId,
        installmentId: installment._id,
        amount: installment.amount,
        paymentDate: new Date().toISOString(),
        paymentMode: 'Cash',
      });

    const pending = await request(app).get('/api/fees/pending').set('Authorization', `Bearer ${token}`);
    expect(pending.body.data.map(installment => installment._id)).toContain(nextPayable.id);
    expect((await lookupPayment()).body.data).toMatchObject({ _id: firstPayable.id, amount: 1000 });

    const blocked = await record(nextPayable);
    expect(blocked.statusCode).toBe(409);
    expect(blocked.body.error).toBe('PAYMENT_OUT_OF_ORDER');
    expect(upload).not.toHaveBeenCalled();
    expect(await Payment.countDocuments({ studentId })).toBe(0);
    expect((await Installment.findById(nextPayable.id)).status).toBe('Pending');

    const attempts = await Promise.all([record(firstPayable), record(firstPayable)]);
    expect(attempts.filter(res => res.statusCode === 201)).toHaveLength(1);
    expect(attempts.some(res => [400, 409].includes(res.statusCode))).toBe(true);
    expect(await Payment.countDocuments({ studentId })).toBe(1);
    expect((await FeeStructure.findById(fees.id)).amountPaid).toBe(1000);
    expect((await lookupPayment()).body.data._id).toBe(nextPayable.id);

    expect((await record(nextPayable)).statusCode).toBe(201);
    expect((await lookupPayment()).statusCode).toBe(404);
    expect(await Payment.countDocuments({ studentId })).toBe(2);
  });
});
