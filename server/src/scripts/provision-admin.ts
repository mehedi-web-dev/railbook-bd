import { z } from 'zod';
import { auth } from '../config/auth.js';
import { connectDatabase, disconnectDatabase, getMongoDb } from '../config/db.js';

const adminEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).default('RailBook Admin'),
  ADMIN_EMAIL: z.string().trim().email('Valid ADMIN_EMAIL is required'),
  ADMIN_PASSWORD: z
    .string()
    .min(12, 'ADMIN_PASSWORD must be at least 12 characters long'),
  ADMIN_PROMOTE_EXISTING: z
    .enum(['true', 'false'])
    .optional()
    .default('false'),
});

const provisionAdmin = async (): Promise<void> => {
  const parsed = adminEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('❌ Invalid admin provisioning environment variables:');
    for (const issue of parsed.error.issues) {
      console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PROMOTE_EXISTING } =
    parsed.data;
  const normalizedEmail = ADMIN_EMAIL.toLowerCase();

  await connectDatabase();

  try {
    const db = getMongoDb();
    const existingUser = await db
      .collection<{ _id: unknown; id?: string; email: string; role?: string }>(
        'user'
      )
      .findOne({ email: normalizedEmail });

    if (existingUser) {
      const roles = (existingUser.role ?? '')
        .split(',')
        .map((r) => r.trim().toLowerCase());

      if (roles.includes('admin')) {
        console.log(
          `ℹ️ Admin already provisioned for ${normalizedEmail}. Skipping duplicate creation.`
        );
        return;
      }

      if (ADMIN_PROMOTE_EXISTING !== 'true') {
        console.error(
          `❌ User ${normalizedEmail} already exists with role "${existingUser.role ?? 'user'}". Set ADMIN_PROMOTE_EXISTING=true after verifying user identity to promote.`
        );
        process.exitCode = 1;
        return;
      }

      const userId = existingUser.id ?? String(existingUser._id);
      await db
        .collection('user')
        .updateOne({ _id: existingUser._id }, { $set: { role: 'admin' } });

      console.log(`✅ Existing user promoted to admin: ${normalizedEmail} (id: ${userId})`);
      return;
    }

    const result = await auth.api.createUser({
      body: {
        name: ADMIN_NAME,
        email: normalizedEmail,
        password: ADMIN_PASSWORD,
        role: 'admin',
      },
    });

    console.log(
      `✅ Initial admin provisioned: ${result.user.email} (id: ${result.user.id})`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Admin provisioning failed:', message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

void provisionAdmin();
