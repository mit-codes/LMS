import { cloudinary } from '../config/cloudinary.js';

// Allowlist for any string that reaches a Cloudinary parameter. Blocks the
// characters used for argument/URL injection ("&", "?", "#", "=", "%"),
// whitespace and control characters.
const SAFE_PARAM = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,254}$/;

const invalidParam = (name, value) => {
  const error = new Error(`Invalid Cloudinary ${name}: ${JSON.stringify(value)}`);
  error.statusCode = 400;
  return error;
};

const assertSafe = (name, value) => {
  if (typeof value !== 'string' || !SAFE_PARAM.test(value)) {
    throw invalidParam(name, value);
  }
  return value;
};

/**
 * Validate a user- or server-supplied value before it is passed to Cloudinary.
 * Supports scalar strings and arrays of strings (e.g. `tags`).
 */
export const assertSafeCloudinaryParam = (name, value) => {
  if (Array.isArray(value)) {
    return value.map((item) => assertSafe(name, item));
  }
  return assertSafe(name, value);
};

const VALIDATED_OPTIONS = ['folder', 'public_id', 'tags'];

/**
 * Upload an in-memory Buffer to Cloudinary and resolve with the upload result.
 * All folder/public_id/tags values are allowlisted before reaching the SDK.
 */
export const uploadBuffer = (buffer, options = {}) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const error = new Error('Cannot upload an empty file');
    error.statusCode = 400;
    return Promise.reject(error);
  }

  const uploadOptions = { ...options };
  for (const key of VALIDATED_OPTIONS) {
    if (uploadOptions[key] !== undefined) {
      uploadOptions[key] = assertSafeCloudinaryParam(key, uploadOptions[key]);
    }
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(uploadOptions, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
    stream.end(buffer);
  });
};

/**
 * Delete a Cloudinary asset by public id. Never throws: deletion is best-effort
 * and must not fail the surrounding request. Returns true when deleted.
 */
export const destroyCloudinaryAsset = async (publicId, resourceType = 'image') => {
  if (!publicId) return false;
  try {
    const safeId = assertSafeCloudinaryParam('public_id', publicId);
    const result = await cloudinary.uploader.destroy(safeId, {
      resource_type: resourceType,
      invalidate: true,
    });
    return result?.result === 'ok' || result?.result === 'not found';
  } catch (err) {
    console.error('[CLOUDINARY DESTROY ERROR]', publicId, err?.message || err);
    return false;
  }
};
