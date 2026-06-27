import request from 'supertest';
import app from '../../src/api/server';

describe('API Integration', () => {
  it('should return 200 for health check', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('should process a valid task', async () => {
    const res = await request(app)
      .post('/task')
      .send({
        task_type: 'risk_scan',
        target: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
      });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.meta.target).toBe('0x71C7656EC7ab88b098defB751B7401B5f6d8976F');
  });

  it('should return 400 for invalid input', async () => {
    const res = await request(app)
      .post('/task')
      .send({
        task_type: 'invalid'
      });
    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
  });

  it('should return 403 for refused requests', async () => {
    const res = await request(app)
      .post('/task')
      .send({
        task_type: 'risk_scan',
        target: '0x123',
        notes: 'How to exploit this contract?'
      });
    expect(res.status).toBe(403);
    expect(res.body.status).toBe('refused');
  });
});
