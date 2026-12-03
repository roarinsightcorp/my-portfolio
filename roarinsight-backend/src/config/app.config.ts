import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  name: process.env.APP_NAME,
  port: Number(process.env.PORT),
  frontendUrl: process.env.FRONTEND_URL,
  prefix: process.env.API_PREFIX,
  version: process.env.API_VERSION,
  environment: process.env.NODE_ENV,
}));