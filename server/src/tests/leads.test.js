import request from 'supertest';
import app from '../server.js';
import { connect, closeDatabase, clearDatabase } from './setup/db.js';
import User from '../models/User.js';
import Lead from '../models/Lead.js';
import jwt from 'jsonwebtoken';

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

const generateAdminToken = (userId) => {
  return jwt.sign({ userId, role: 'admin', name: 'Admin' }, process.env.JWT_SECRET || 'testsecret', {
    expiresIn: '1h',
  });
};

describe('Leads API Endpoints', () => {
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

  it('should create a new lead', async () => {
    const leadData = {
      name: 'John Doe',
      mobile: '9876543210',
      source: 'Website',
    };

    const res = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send(leadData);

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('John Doe');
  });

  it('should not allow unauthorized users to create leads', async () => {
    const res = await request(app)
      .post('/api/leads')
      .send({ name: 'Test', mobile: '123', source: 'Website' });
    
    expect(res.statusCode).toEqual(401);
  });
});
