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

describe('Security Headers', () => {
  it('should have security headers in response', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toEqual(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toContain('max-age=');
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['x-download-options']).toBeDefined();
    expect(res.headers['x-permitted-cross-domain-policies']).toBeDefined();
  });
});

describe('Email Integration', () => {
  it.each([
    ['unknown@example.com', 'This email is not registered for portal access.'],
    ['TSA-2025-999', 'This Student ID is not registered for portal access.'],
  ])('reports an unregistered reset identifier %s', async (identifier, message) => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ identifier });

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ success: false, error: 'ACCOUNT_NOT_REGISTERED', message });
  });

  it('should trigger email sending for forgot password', async () => {
    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      role: 'student',
    });
    await user.save();

    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'test@example.com' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('reset link has been sent');
  });
});

describe('Lead CSV Export', () => {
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

    await Lead.create([
      {
        name: 'John Doe',
        mobile: '9876543210',
        source: 'Website',
        email: 'john@example.com',
        status: 'New',
        isConverted: false,
      },
      {
        name: 'Jane Smith',
        mobile: '9876543211',
        source: 'Walk-In',
        email: 'jane@example.com',
        status: 'Contacted',
        isConverted: false,
      },
    ]);
  });

  it('should export leads as CSV', async () => {
    const res = await request(app)
      .get('/api/leads/export')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toEqual(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('attachment');
    expect(res.text).toContain('John Doe');
    expect(res.text).toContain('Jane Smith');
    expect(res.text).toContain('Website');
    expect(res.text).toContain('Walk-In');
  });
});

describe('Lead CSV Import', () => {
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

  it('should import leads from CSV', async () => {
    const csvContent = `name,mobile,whatsapp,email,source,status
John Doe,9876543210,,john@example.com,Website,New
Jane Smith,9876543211,+919876543211,jane@example.com,Walk-In,Contacted
Bob Wilson,9876543212,,bob@example.com,Facebook,Interested`;

    const res = await request(app)
      .post('/api/leads/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from(csvContent), 'leads.csv');

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('imported successfully');
    expect(res.body.data.imported).toBe(3);

    const leads = await Lead.find();
    expect(leads.length).toBe(3);
    expect(leads[0].name).toBe('John Doe');
    expect(leads[0].mobile).toBe('9876543210');
    expect(leads[0].source).toBe('Website');
  });

  it('should reject duplicate mobile numbers in CSV import', async () => {
    await Lead.create({
      name: 'Existing Lead',
      mobile: '9876543210',
      source: 'Website',
    });

    const csvContent = `name,mobile,whatsapp,email,source,status
John Doe,9876543210,,john@example.com,Website,New
Jane Smith,9876543211,,jane@example.com,Walk-In,Contacted`;

    const res = await request(app)
      .post('/api/leads/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from(csvContent), 'leads.csv');

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.imported).toBe(1);
    expect(res.body.data.errors).toContain('Row 2: Lead with mobile 9876543210 already exists');

    const leads = await Lead.find();
    expect(leads.length).toBe(2);
  });
});
