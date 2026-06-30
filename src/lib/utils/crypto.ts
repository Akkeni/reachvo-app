import crypto from 'crypto';

// Server-side ONLY
if (typeof window !== 'undefined') {
  throw new Error('This module can only be executed on the server side.');
}

/**
 * Resolves the 32-byte encryption key for a given key ID from the environment.
 * Expects environment variables in the format: ENCRYPTION_SECRET_<KEY_ID>
 * Fallbacks to ENCRYPTION_SECRET if no key-specific variable is declared.
 */
function getKey(keyId: string): Buffer {
  const envVarName = `ENCRYPTION_SECRET_${keyId.toUpperCase()}`;
  const secret = process.env[envVarName] || process.env.ENCRYPTION_SECRET;
  
  if (!secret) {
    throw new Error(`Encryption secret for key ID "${keyId}" is not configured in environment.`);
  }

  // Derive 32-byte key using SHA-256 hash of the secret
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Returns the currently active encryption key ID.
 */
export const ACTIVE_KEY_ID = process.env.ENCRYPTION_KEY_ID || 'v1';

/**
 * Encrypts a string using AES-256-GCM.
 * Returns a colon-separated formatted string containing: iv:authTag:ciphertext (all in hex).
 */
export function encrypt(text: string, keyId: string = ACTIVE_KEY_ID): string {
  if (!text) return '';
  
  const key = getKey(keyId);
  const iv = crypto.randomBytes(12); // Standard 12 bytes IV for GCM
  
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a formatted AES-256-GCM ciphertext string.
 */
export function decrypt(formattedCiphertext: string, keyId: string): string {
  if (!formattedCiphertext) return '';

  const parts = formattedCiphertext.split(':');
  
  if (parts.length !== 3) {
    // Fallback for legacy or mock unencrypted tokens
    return formattedCiphertext;
  }

  const key = getKey(keyId);

  const [ivHex, authTagHex, encryptedHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
