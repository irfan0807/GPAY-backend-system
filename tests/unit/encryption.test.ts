import { encryptionService } from '@shared/utils/encryption';

describe('EncryptionService', () => {
  const testText = 'This is a secret message';
  const testPassword = 'testpassword123';

  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt text correctly', () => {
      const encrypted = encryptionService.encrypt(testText);
      
      expect(encrypted).toHaveProperty('encrypted');
      expect(encrypted).toHaveProperty('iv');
      expect(encrypted).toHaveProperty('tag');
      expect(encrypted.encrypted).not.toBe(testText);

      const decrypted = encryptionService.decrypt(encrypted);
      expect(decrypted).toBe(testText);
    });

    it('should produce different encrypted output for same input', () => {
      const encrypted1 = encryptionService.encrypt(testText);
      const encrypted2 = encryptionService.encrypt(testText);
      
      expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
      expect(encrypted1.iv).not.toBe(encrypted2.iv);
    });
  });

  describe('password hashing', () => {
    it('should hash password correctly', () => {
      const { hash, salt } = encryptionService.hashPassword(testPassword);
      
      expect(hash).toBeDefined();
      expect(salt).toBeDefined();
      expect(hash).not.toBe(testPassword);
      expect(salt).toHaveLength(64); // 32 bytes in hex
    });

    it('should verify password correctly', () => {
      const { hash, salt } = encryptionService.hashPassword(testPassword);
      
      const isValid = encryptionService.verifyPassword(testPassword, hash, salt);
      expect(isValid).toBe(true);

      const isInvalid = encryptionService.verifyPassword('wrongpassword', hash, salt);
      expect(isInvalid).toBe(false);
    });
  });

  describe('secure token generation', () => {
    it('should generate secure tokens', () => {
      const token1 = encryptionService.generateSecureToken();
      const token2 = encryptionService.generateSecureToken();
      
      expect(token1).toHaveLength(64); // 32 bytes in hex
      expect(token2).toHaveLength(64);
      expect(token1).not.toBe(token2);
    });

    it('should generate tokens of specified length', () => {
      const token = encryptionService.generateSecureToken(16);
      expect(token).toHaveLength(32); // 16 bytes in hex
    });
  });
});