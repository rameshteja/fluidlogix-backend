export default () => ({
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  apiPrefix: process.env.API_PREFIX || 'api/v1',
  appName: process.env.APP_NAME || 'FluidLogix Backend API',
  jwt: {
    secret: process.env.JWT_SECRET || 'fluidlogix_super_secret_jwt_key_2026',
    expiresIn: process.env.JWT_EXPIRATION || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'fluidlogix_refresh_secret_key_2026',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRATION || '30d',
  },
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  },
});
