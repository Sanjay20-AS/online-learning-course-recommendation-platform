import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';
async function bootstrap() {
 const app = await NestFactory.create(AppModule);
 app.use(helmet());
 app.enableCors({ origin: process.env.WEB_ORIGIN || 'http://localhost:3000', credentials: true });
 app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
 await app.listen(Number(process.env.API_PORT || 3001), '0.0.0.0');
}
bootstrap();
