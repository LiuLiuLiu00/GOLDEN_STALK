import { NestFactory } from '@nestjs/core';
import { ExpressAdapter, type NestExpressApplication } from '@nestjs/platform-express';
import { configureApp } from '@lark-apaas/fullstack-nestjs-core';
import express, { type Express } from 'express';
import { __express as hbsExpressEngine } from 'hbs';
import { join } from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { AppModule } from './app.module';

// 清理云数据库连接串中 postgres.js 不支持的参数（保留 schema：平台 SDK 用它推导数据库角色后缀）
if (process.env.SUDA_DATABASE_URL) {
  try {
    const url = new URL(process.env.SUDA_DATABASE_URL);
    url.searchParams.delete('channel_binding');
    process.env.SUDA_DATABASE_URL = url.toString();
  } catch {
    /* ignore invalid url */
  }
}

let serverPromise: Promise<Express> | null = null;

async function createServer(): Promise<Express> {
  const expressApp = express();
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    new ExpressAdapter(expressApp),
    { abortOnError: false },
  );
  await configureApp(app, { disableSwagger: true });
  app.setBaseViewsDir(join(process.cwd(), 'views'));
  app.setViewEngine('html');
  app.engine('html', hbsExpressEngine);
  await app.init();
  return expressApp;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (!serverPromise) {
    serverPromise = createServer().catch((error: unknown) => {
      serverPromise = null;
      throw error;
    });
  }
  const server = await serverPromise;
  // 让平台 ViewContextMiddleware 按根路径（basename = "/"）渲染，而不是默认的 /app/
  if (!req.headers['x-miaoda-custom-host']) {
    req.headers['x-miaoda-custom-host'] = '1';
  }
  server(req as never, res as never);
}
