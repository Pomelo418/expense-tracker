// Runs before the test framework loads — safe for env vars only
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-secret-key-for-jest-only';
