process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';
process.env.BCRYPT_SALT_ROUNDS = '4'; // keep hashing fast in tests
