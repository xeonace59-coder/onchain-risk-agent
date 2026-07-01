import winston from 'winston';

const redactSensitiveData = winston.format((info) => {
  const sensitiveKeys = ['private_key', 'seed_phrase', 'password', 'secret', 'apiKey'];
  const redact = (obj: any) => {
    for (const key in obj) {
      if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk.toLowerCase()))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        redact(obj[key]);
      }
    }
  };

  if (info.metadata) {
    redact(info.metadata);
  }
  return info;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    redactSensitiveData(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
  ],
});

export default logger;
