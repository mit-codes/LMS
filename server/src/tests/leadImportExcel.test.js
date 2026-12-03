import request from 'supertest';
import jwt from 'jsonwebtoken';
import XLSX from 'xlsx';
import app from '../server.js';
import { connect, closeDatabase, clearDatabase } from './setup/db.js';
import User from '../models/User.js';
import Lead from '../models/Lead.js';

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const adminToken = async () => {
  process.env.JWT_SECRET = 'testsecret';
  const admin = await new User({
    name: 'Admin User',
    email: 'admin@toptel.com',
    password: 'password123',
    role: 'admin',
  }).save();
  return jwt.sign({ userId: admin._id, role: 'admin', name: 'Admin' }, 'testsecret', {
    expiresIn: '1h',
  });
};

const buildWorkbook = (rows) => {
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
};

describe('Lead Excel import', () => {
  it('imports a small .xlsx workbook', async () => {
    const token = await adminToken();
    const buffer = buildWorkbook([
      ['name', 'mobile', 'email', 'source'],
      ['Alice Sharma', '9876543210', 'alice@example.com', 'Website'],
      ['Bob Verma', '9876543211', 'bob@example.com', 'Walk-In'],
    ]);

    const res = await request(app)
      .post('/api/leads/import-excel')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', buffer, { filename: 'leads.xlsx', contentType: XLSX_MIME });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.imported).toBe(2);

    const stored = await Lead.find({}).sort('mobile').lean();
    expect(stored).toHaveLength(2);
    expect(stored[0].name).toBe('Alice Sharma');
    expect(stored[1].name).toBe('Bob Verma');
  });

  it('still imports a .csv file through /import', async () => {
    const token = await adminToken();
    const csv = [
      'name,mobile,email,source',
      'Carol Singh,9876543212,carol@example.com,Website',
    ].join('\n');

    const res = await request(app)
      .post('/api/leads/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from(csv, 'utf-8'), { filename: 'leads.csv', contentType: 'text/csv' });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.imported).toBe(1);
  });

  it('rejects legacy .xls files', async () => {
    const token = await adminToken();

    const res = await request(app)
      .post('/api/leads/import-excel')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('not really excel'), {
        filename: 'leads.xls',
        contentType: 'application/vnd.ms-excel',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/xlsx or \.csv/i);
  });

  it('rejects files larger than 2 MB', async () => {
    const token = await adminToken();
    const oversized = Buffer.alloc(2 * 1024 * 1024 + 1, 0x61);

    const res = await request(app)
      .post('/api/leads/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', oversized, { filename: 'big.csv', contentType: 'text/csv' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/File too large/i);
  });
});
