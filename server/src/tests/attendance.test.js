import request from 'supertest';
import app from '../server.js';
import { connect, closeDatabase, clearDatabase } from './setup/db.js';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

const generateAdminToken = (userId) => {
  return jwt.sign({ userId, role: 'admin', name: 'Admin' }, process.env.JWT_SECRET || 'testsecret', {
    expiresIn: '1h',
  });
};

describe('Attendance API Endpoints', () => {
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

  it('should get attendance alerts for students below 75%', async () => {
    const res = await request(app)
      .get('/api/attendance/alerts')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
