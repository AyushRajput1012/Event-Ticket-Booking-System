/**
 * Seeds the database with the initial admin account.
 * Usage: npm run db:seed   (reads ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD)
 * Safe to run repeatedly: existing records are left untouched.
 */
import { pool } from './client.js';
import { hashPassword } from '../lib/password.js';
import { createUser, findUserByEmail } from '../modules/auth/user.repository.js';

async function seedAdmin(): Promise<void> {
  const name = process.env.ADMIN_NAME || 'Admin';
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set - skipping admin seed.');
    return;
  }
  if (await findUserByEmail(email)) {
    console.log(`Admin ${email} already exists.`);
    return;
  }
  await createUser({ name, email, passwordHash: await hashPassword(password), role: 'ADMIN' });
  console.log(`Created admin ${email}.`);
}

async function main(): Promise<void> {
  await seedAdmin();
}

main()
  .catch((error: unknown) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
