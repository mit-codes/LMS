import request from 'supertest';
import app from '../server.js';
import { connect, closeDatabase, clearDatabase } from './setup/db.js';
import User from '../models/User.js';
import Course from '../models/Course.js';
import jwt from 'jsonwebtoken';

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

const generateAdminToken = (userId) => {
  return jwt.sign({ userId, role: 'admin', name: 'Admin' }, process.env.JWT_SECRET || 'testsecret', {
    expiresIn: '1h',
  });
};

describe('Courses and Batches API Endpoints', () => {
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

  it('should create a new course', async () => {
    const courseData = {
      name: 'Full Stack Web Development',
      duration: { value: 6, unit: 'months' },
      totalFee: 50000,
    };

    const res = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${token}`)
      .send(courseData);

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Full Stack Web Development');
  });
});
