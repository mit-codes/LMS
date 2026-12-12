import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { connect, closeDatabase, clearDatabase } from './setup/db.js';

const secureUrl = 'https://res.cloudinary.com/demo/image/upload/v1/toptel-profiles/user-test.png';
const uploadBufferMock = jest.fn(async () => ({
  secure_url: secureUrl,
  public_id: 'toptel-profiles/user-test',
}));

jest.unstable_mockModule('../utils/cloudinaryUpload.js', () => ({
  uploadBuffer: uploadBufferMock,
  assertSafeCloudinaryParam: (name, value) => value,
  destroyCloudinaryAsset: jest.fn(async () => true),
}));

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

let app;

beforeAll(async () => {
  process.env.JWT_SECRET = 'testsecret';
  await connect();
  ({ default: app } = await import('../server.js'));
});
afterEach(async () => {
  uploadBufferMock.mockClear();
  await clearDatabase();
});
afterAll(async () => await closeDatabase());

describe('Profile photo upload', () => {
  it('sends a non-empty buffer to Cloudinary and saves the returned URL', async () => {
    const user = await new User({
      name: 'Photo User',
      email: 'photo@example.com',
      password: 'password123',
      role: 'admin',
    }).save();

    const token = jwt.sign({ userId: user._id, role: 'admin', name: 'Admin' }, 'testsecret', {
      expiresIn: '1h',
    });

    const res = await request(app)
      .post('/api/auth/me/photo')
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', PNG_1X1, { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(uploadBufferMock).toHaveBeenCalledTimes(1);

    const [buffer, options] = uploadBufferMock.mock.calls[0];
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(0);
    expect(options).toMatchObject({ folder: 'toptel-profiles', resource_type: 'image' });

    const updated = await User.findById(user._id);
    expect(updated.photo).toBe(secureUrl);
    expect(res.body.data.photo).toBe(secureUrl);
  });

  it('rejects a non-image file', async () => {
    const user = await new User({
      name: 'Photo User',
      email: 'photo2@example.com',
      password: 'password123',
      role: 'admin',
    }).save();

    const token = jwt.sign({ userId: user._id, role: 'admin', name: 'Admin' }, 'testsecret', {
      expiresIn: '1h',
    });

    const res = await request(app)
      .post('/api/auth/me/photo')
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', Buffer.from('not an image'), {
        filename: 'evil.txt',
        contentType: 'text/plain',
      });

    expect(res.statusCode).toBe(400);
    expect(uploadBufferMock).not.toHaveBeenCalled();
  });
});
