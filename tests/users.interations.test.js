import request from 'supertest';
import app from '../src/app.js';
import AppDataSource from '../src/data-source.js';

const TEST_EMAIL = 'testuser@example.com';

describe('POST /users', () => {
  let userRepo;

  beforeAll(async () => {
    await AppDataSource.initialize();
    userRepo = AppDataSource.getRepository('User');
    await userRepo.delete({ email: TEST_EMAIL });
  });

  afterEach(async () => {
    await userRepo.delete({ email: TEST_EMAIL });
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  it('creates a user and stores it in the database', async () => {
    const res = await request(app).post('/users').send({
      name: 'Test User',
      email: TEST_EMAIL,
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe(TEST_EMAIL);

    const user = await userRepo.findOneBy({ email: TEST_EMAIL });
    expect(user).not.toBeNull();
    expect(user.name).toBe('Test User');
    expect(user.passwordHash).not.toBe('password123');
  });

  it('does not allow a duplicate email', async () => {
    const data = {
      name: 'Test User',
      email: TEST_EMAIL,
      password: 'password123',
    };

    const first = await request(app).post('/users').send(data);
    const second = await request(app).post('/users').send(data);

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(await userRepo.countBy({ email: TEST_EMAIL })).toBe(1);
  });

  it('rejects an invalid email', async () => {
    const res = await request(app).post('/users').send({
      name: 'Test User',
      email: 'not-an-email',
      password: 'password123',
    });

    expect(res.status).toBe(400);
    expect(await userRepo.countBy({ email: 'not-an-email' })).toBe(0);
  });

  it('rejects a short password', async () => {
    const res = await request(app).post('/users').send({
      name: 'Test User',
      email: TEST_EMAIL,
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(await userRepo.countBy({ email: TEST_EMAIL })).toBe(0);
  });

  it('rejects a missing name', async () => {
    const res = await request(app).post('/users').send({
      email: TEST_EMAIL,
      password: 'password123',
    });

    expect(res.status).toBe(400);
    expect(await userRepo.countBy({ email: TEST_EMAIL })).toBe(0);
  });
});