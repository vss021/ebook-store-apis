import { env } from '../src/config/env.js';

export const productionRefusal = (args, isProduction = env.isProduction) =>
  isProduction && !args.includes('--allow-production')
    ? 'NODE_ENV is production. Run again with --allow-production if you really mean it.'
    : null;

export function stopInProduction(args) {
  const refusal = productionRefusal(args);
  if (refusal) {
    console.error(refusal);
    process.exit(1);
  }
}
