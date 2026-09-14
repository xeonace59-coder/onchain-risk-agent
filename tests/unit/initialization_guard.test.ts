import request from 'supertest';
import express from 'express';

describe('Initialization Guard Middleware', () => {
  let app: express.Express;
  let isResourceServerReady = false;
  let resourceServer: any = { mock: true };

  beforeEach(() => {
    isResourceServerReady = false;
    app = express();
    app.use(express.json());

    app.use((req, res, next) => {
      if (resourceServer && !isResourceServerReady) {
        if (req.path === '/task') {
          return res.status(503).json({ status: 'error', error: 'Service initializing' });
        }
      }
      next();
    });

    app.post('/task', (req, res) => {
      res.json({ status: 'success' });
    });
  });

  it('should return 503 Service Unavailable when resourceServer is not ready', async () => {
    const res = await request(app).post('/task').send({});
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', error: 'Service initializing' });
  });

  it('should proceed to route handler when resourceServer is ready', async () => {
    isResourceServerReady = true;
    const res = await request(app).post('/task').send({});
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'success' });
  });
});
