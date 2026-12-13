/** Data access for users. No business rules live here. */
import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users, type NewUserRow, type UserRow } from '../../db/schema.js';

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}

export async function createUser(data: NewUserRow): Promise<UserRow> {
  const [user] = await db.insert(users).values(data).returning();
  if (!user) throw new Error('Failed to create user');
  return user;
}

export async function updateUserPasswordHash(id: string, passwordHash: string): Promise<void> {
  await db.update(users).set({ passwordHash }).where(eq(users.id, id));
}
