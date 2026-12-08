import { resolveTestEnv } from './test-env.js';

Object.assign(process.env, resolveTestEnv());
