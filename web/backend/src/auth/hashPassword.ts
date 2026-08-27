#!/usr/bin/env node
// One-time deploy-time helper: prints an argon2id hash for ADMIN_PASSWORD_HASH.
// Usage: tsx src/auth/hashPassword.ts "your-chosen-password"
import { hashPassword } from "./password.js";

const raw = process.argv[2];
if (!raw) {
  console.error('Usage: tsx src/auth/hashPassword.ts "your-chosen-password"');
  process.exit(1);
}

const hash = await hashPassword(raw);
console.log(hash);
