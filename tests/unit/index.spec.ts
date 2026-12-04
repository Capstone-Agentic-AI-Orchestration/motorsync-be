import request from 'supertest';

import { app, SERVICE_NAME } from '../../src/app';

describe('motorsync-be', () => {
  it('exports SERVICE_NAME', () => {
    expect(SERVICE_NAME).toBe('motorsync-be');
  });

  it('answers GET /health', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('accepts a valid inquiry without claiming delivery or retention', async () => {
    const res = await request(app).post('/inquiries').send({
      name: 'Alex Rider',
      email: '  alex@example.com  ',
      phone: '+1 (555) 123-4567',
      message: 'Could you check my brakes?',
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ message: 'Thanks for reaching out to MotorSync.' });
      expect(res.body.message).not.toMatch(/received|delivered|saved|stored|retained/i);
  });

  it.each([
    [{ name: '', email: 'alex@example.com', message: 'Hello' }],
    [{ name: 'Alex', email: 'invalid', message: 'Hello' }],
    [{ name: 'Alex', email: '  invalid  ', message: 'Hello' }],
    [{ name: 'Alex', email: 'alex@example.com', message: ' ' }],
    [{ name: 'Alex', email: 'alex@example.com', phone: 'call me', message: 'Hello' }],
    [{ name: 'x'.repeat(101), email: 'alex@example.com', message: 'Hello' }],
  ])('rejects invalid inquiry fields', async inquiry => {
    const res = await request(app).post('/inquiries').send(inquiry);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('returns a safe 400 error for malformed JSON', async () => {
    const res = await request(app)
      .post('/inquiries')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Please provide valid JSON.' });
  });
});
