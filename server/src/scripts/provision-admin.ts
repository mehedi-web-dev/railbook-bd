import { z } from 'zod';
import { auth } from '../config/auth.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';

const adminEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).default('RailBook Admin'),
  ADMIN_EMAIL: z.string().trim().email('Valid ADMIN_EMAIL is required'),
  ADMIN_PASSWORD: z
    .string()
    .min(12, 'ADMIN_PASSWORD must be at least 12 characters long'),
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

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;

  await connectDatabase();

  try {
    const result = await auth.api.createUser({
      body: {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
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
