import crypto from 'node:crypto';
import express from 'express';
import AppDataSource from './data-source.js';

const app = express();
app.use(express.json());

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

app.post('/users', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'a valid email is required' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res
      .status(400)
      .json({ error: 'password must be at least 8 characters' });
  }

  try {
    const userRepo = AppDataSource.getRepository('User');

    const user = userRepo.create({
      name: name.trim(),
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
    });
    const saved = await userRepo.save(user);

    return res.status(201).json({
      id: saved.id,
      name: saved.name,
      email: saved.email,
      createdAt: saved.createdAt,
    });
  } catch (err) {
    const code = err.driverError?.code || err.code;
    if (code === '23505') {
      return res.status(409).json({ error: 'email already registered' });
    }
    console.error(err);
    return res.status(500).json({ error: 'internal server error' });
  }
});

export default app;