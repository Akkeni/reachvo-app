import { describe, it, expect, beforeAll } from 'vitest';
import { encrypt, decrypt, ACTIVE_KEY_ID } from './crypto';

describe('Crypto Utility (AES-256-GCM)', () => {
  beforeAll(() => {
    process.env.ENCRYPTION_SECRET = 'super-secret-development-passphrase-32-chars';
    process.env.ENCRYPTION_SECRET_V2 = 'another-super-secret-passphrase-v2-32-chars';
  });

  it('should encrypt and decrypt correctly using the default key', () => {
    const text = 'Skoop secret token 12345';
    const ciphertext = encrypt(text);
    
    expect(ciphertext).toBeDefined();
    expect(ciphertext).toContain(':');
    
    const decrypted = decrypt(ciphertext, ACTIVE_KEY_ID);
    expect(decrypted).toBe(text);
  });

  it('should support dynamic key rotation by specifying keyId', () => {
    const text = 'LinkedIn premium credentials';
    const ciphertextV2 = encrypt(text, 'v2');
    
    const decryptedV2 = decrypt(ciphertextV2, 'v2');
    expect(decryptedV2).toBe(text);

    // Decrypting with wrong key should fail
    expect(() => decrypt(ciphertextV2, 'v1')).toThrow();
  });

  it('should handle empty or undefined values gracefully', () => {
    expect(encrypt('')).toBe('');
    expect(decrypt('', 'v1')).toBe('');
  });

  it('should throw error on invalid ciphertext format', () => {
    expect(() => decrypt('invalid-format-no-colons', 'v1')).toThrow(
      'Invalid ciphertext format'
    );
  });
});
