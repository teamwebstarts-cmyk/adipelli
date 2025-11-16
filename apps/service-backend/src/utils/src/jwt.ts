import jwt from 'jsonwebtoken';
import CryptoJS from 'crypto-js';
import { Exception } from './exception';

// Define a generic Tokenizer class
export class Tokenizer<Payload extends object> {
  /*
    Manage tokens with @secret expiring in @expiresIn.
    Encrypt/decrypt the payload using @encryptionKey if passed.
  */
  constructor(
    private readonly secret: string,
    private readonly jwtOptions: object,
    private readonly encryptionKey?: string
  ) {}

  generate(payload: Payload): string {
    let data = JSON.stringify(payload);
    
    if (this.encryptionKey) {
      data = CryptoJS.AES.encrypt(data, this.encryptionKey).toString();
    }
  
    return jwt.sign({ data }, this.secret, this.jwtOptions);
  }

  verify(token: string): Payload {
    try {
      // Verify the JWT token
      let data: any = jwt.verify(token, this.secret);
  
      // Decrypt the data if an encryption key is provided
      if (this.encryptionKey) {
        const bytes = CryptoJS.AES.decrypt(data.data, this.encryptionKey);
        data = bytes.toString(CryptoJS.enc.Utf8);
      } else {
        data = data.data;
      }
  
      return JSON.parse(data) as Payload;
    } catch (error) {
      throw new Exception('Token verification failed', error, token);
    }
  }

  decrypt(encryptedData: string): any {
    try {
        if (!this.encryptionKey) {
            throw new Error('Encryption key is not defined');
        }

        const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
        const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
        return JSON.parse(decryptedData);
    } catch (error) {
        throw new Exception('Data decryption failed', error);
    }
  }
}

/**
 * Decode a JWT token into its payload without verification
 * @param token JWT token to decode
 * @returns Decoded payload object
 */
export function decodeToken(token: string): any {
  const decoded = jwt.decode(token);
  if (!decoded) {
    throw new Exception("Decode didn't return a thing", token);
  }
  return decoded;
}

/**
 * Extract the expiration date from a JWT token
 * @param token JWT token to decode
 * @returns Date object representing the expiration date
 */
export function decodeExpireAt(token: string): Date {
  const decoded = decodeToken(token);
  const exp = (decoded as any).exp;
  if (!exp || typeof exp !== 'number') {
    throw new Exception('Token does not have an expiration date', token);
  }
  return new Date(exp * 1000);
}

export default Tokenizer;
