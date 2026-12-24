import { scrypt, scryptSync, timingSafeEqual } from 'node:crypto';

// Cùng định dạng/tham số Node scrypt mặc định đã dùng khi seed; không đổi hash cũ.
const dummySalt = '00000000000000000000000000000000';
const dummyHash = `scrypt$${dummySalt}$${scryptSync('dummy-verification-only', dummySalt, 64).toString('hex')}`;
export async function verifyPassword(password: string, storedHash?: string): Promise<boolean> {
  const valid = /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(storedHash ?? '');
  const [, salt, digest] = (valid ? storedHash! : dummyHash).split('$');
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key));
  });
  return timingSafeEqual(actual, Buffer.from(digest, 'hex')) && valid;
}
