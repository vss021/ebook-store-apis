/**
 * Creates a store admin, or promotes an existing user.
 *
 *   ADMIN_PASSWORD='...' npm run create-admin -- --username=asha --email=asha@example.com
 *   npm run create-admin -- --promote=asha
 *
 * The password is read from ADMIN_PASSWORD only, so it stays out of process lists.
 */
import { parseArgs } from 'node:util';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/modules/users/user.model.js';
import { signUpBody } from '../src/modules/users/user.schemas.js';
import { createUser } from '../src/modules/users/user.service.js';
import { stopInProduction } from './guard.js';

stopInProduction(process.argv);

const { values } = parseArgs({
  options: {
    username: { type: 'string' },
    email: { type: 'string' },
    promote: { type: 'string' },
    'allow-production': { type: 'boolean' },
  },
});

const fail = (message) => {
  console.error(message);
  process.exitCode = 1;
};

async function promote(userName) {
  const result = await User.updateOne({ userName }, { $set: { role: 'admin' } });
  if (!result.matchedCount) return fail(`No user is called "${userName}".`);
  console.log(`"${userName}" is now an admin.`);
}

async function create() {
  const parsed = signUpBody.omit({ address: true }).safeParse({
    userName: values.username,
    email: values.email,
    password: process.env.ADMIN_PASSWORD,
  });
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    return fail(`Pass --username and --email, and set ADMIN_PASSWORD:\n${problems.join('\n')}`);
  }
  const admin = await createUser({ ...parsed.data, address: '' }, 'admin');
  console.log(`Admin "${admin.userName}" created.`);
}

try {
  await connectDatabase();
  await (values.promote ? promote(values.promote) : create());
} catch (error) {
  fail(error.message);
} finally {
  await disconnectDatabase();
}
