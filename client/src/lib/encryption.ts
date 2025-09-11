import CryptoJS from 'crypto-js';

// In a real application, you would derive this key securely from user credentials
// For demo purposes, we'll use a static key per lot/session
const getEncryptionKey = (lotId: string): string => {
  // In production, this would be derived from participant IDs or exchanged securely
  return `chat-key-${lotId}-secret`;
};

export const encryptMessage = (message: string, lotId: string): string => {
  try {
    const key = getEncryptionKey(lotId);
    const encrypted = CryptoJS.AES.encrypt(message, key).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt message');
  }
};

export const decryptMessage = (encryptedMessage: string, lotId: string): string => {
  try {
    const key = getEncryptionKey(lotId);
    const decrypted = CryptoJS.AES.decrypt(encryptedMessage, key);
    const plaintext = decrypted.toString(CryptoJS.enc.Utf8);
    
    if (!plaintext) {
      throw new Error('Decryption returned empty string');
    }
    
    return plaintext;
  } catch (error) {
    console.error('Decryption failed:', error);
    return 'Failed to decrypt message';
  }
};