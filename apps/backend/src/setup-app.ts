import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { UPLOAD_DIR } from './upload/storage.service.js';

/** Shared HTTP setup, used by main.ts and the e2e tests so both behave identically. */
export function setupApp(app: INestApplication, frontendUrl: string) {
  const express = app as NestExpressApplication;
  // Number of proxies in front of the API (1 locally; 2 when hosted: Vercel + Render).
  express.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
  app.setGlobalPrefix('api/v1');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookieParser());
  app.enableCors({
    origin: frontendUrl.split(',').map((s) => s.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-Requested-With'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // drop unknown properties
      forbidNonWhitelisted: true, // …and reject requests that send them
      transform: true,
      stopAtFirstError: true, // one clear message per field
    }),
  );
  // Locally stored uploads. Served with nosniff so a file can never be run as a script.
  express.useStaticAssets(UPLOAD_DIR, {
    prefix: '/uploads/',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  });
}
