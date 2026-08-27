import argon2 from "argon2";

// One-time helper for generating ADMIN_PASSWORD_HASH at deploy time:
//   node --experimental-strip-types src/auth/hashPassword.ts "your-password"
// The raw password is never stored — only the hash goes into the env var.
export async function hashPassword(rawPassword: string): Promise<string> {
  return argon2.hash(rawPassword, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, rawPassword: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, rawPassword);
  } catch {
    // Malformed hash (e.g. misconfigured env var) must fail closed, not throw past the caller.
    return false;
  }
}
