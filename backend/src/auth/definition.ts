import { defineAuth } from '@arki/auth';

import { APP_NAME } from '../info';

/**
 * How a merchant signs in to the studio: email and password, nothing else.
 *
 * `verifyEmail: 'none'` because the demo sends no mail (see `unit.ts`): a
 * new account can use the studio at once, on a laptop with no mail service.
 *
 * Plain data with no engine and no database, so the web app imports it too
 * (the sign-in form shows only the methods listed here).
 */
export const authDefinition = defineAuth({
  app: { name: 'Drop Studio', key: APP_NAME },
  methods: ['password'],
  verifyEmail: 'none',
});
