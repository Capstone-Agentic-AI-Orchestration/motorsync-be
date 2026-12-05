import cors from 'cors';
import express from 'express';
import type { ErrorRequestHandler, Express } from 'express';

export const SERVICE_NAME = 'motorsync-be';

/** Origins allowed to call this API, from the comma-separated CORS_ORIGINS. */
function corsOrigins(): string[] {
  return (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
}

export const app: Express = express();

app.use(cors({ origin: corsOrigins() }));
app.use(express.json());

// What Render polls, and how anything else knows the service is up.
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/inquiries', (req, res) => {
  const body: unknown = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Please provide a valid inquiry.' });
  }

  const inquiry = body as Record<string, unknown>;
  const { name, phone, message } = inquiry;
  const email = typeof inquiry.email === 'string' ? inquiry.email.trim() : inquiry.email;
  if (
    typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100 ||
    typeof email !== 'string' || email.length === 0 || email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof message !== 'string' || message.trim().length === 0 || message.trim().length > 5000
  ) {
    return res.status(400).json({ error: 'Please check your name, email, and message.' });
  }

  if (phone !== undefined) {
    if (typeof phone !== 'string' || phone.length > 30 ||
      (phone.trim() !== '' && (!/^[+()\d\s.-]+$/.test(phone.trim()) || (phone.match(/\d/g)?.length ?? 0) < 7))) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }
  }

  return res.status(201).json({ message: 'Thanks for reaching out to MotorSync.' });
});

// Malformed JSON is a client error; do not expose parser details.
const jsonErrors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error && typeof error === 'object' && 'type' in error && error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Please provide valid JSON.' });
  }
  return next(error);
};
app.use(jsonErrors);
