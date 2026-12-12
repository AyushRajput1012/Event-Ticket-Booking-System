/**
 * Auth business logic: registration and login.
 * Self-registration always creates a USER; admins are created by the seed script.
 */
import { ConflictError, UnauthorizedError } from '../../errors/AppError.js';
import { isUniqueViolation } from '../../lib/dbErrors.js';
import { signAccessToken } from '../../lib/jwt.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import type { UserRow } from '../../db/schema.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { createUser, findUserByEmail } from './user.repository.js';

export type PublicUser = Pick<UserRow, 'id' | 'name' | 'email' | 'role' | 'createdAt'>;

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/** Strips sensitive fields before a user leaves the service layer. */
export function toPublicUser({ id, name, email, role, createdAt }: UserRow): PublicUser {
  return { id, name, email, role, createdAt };
}

function buildAuthResult(user: UserRow): AuthResult {
  return { user: toPublicUser(user), token: signAccessToken({ id: user.id, role: user.role }) };
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const emailTaken = () => new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_REGISTERED');

  if (await findUserByEmail(input.email)) throw emailTaken();

  try {
    const user = await createUser({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: 'USER',
    });
    return buildAuthResult(user);
  } catch (error) {
    // Two concurrent sign-ups with the same email: the DB unique constraint wins.
    if (isUniqueViolation(error)) throw emailTaken();
    throw error;
  }
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await findUserByEmail(input.email);
  // Same error for unknown email and wrong password, so attackers can't probe which emails exist.
  const valid = user ? await verifyPassword(input.password, user.passwordHash) : false;
  if (!user || !valid) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }
  return buildAuthResult(user);
}
