// src/server.ts
import app from './app';
import { verifyDbConnection } from './config/db';
import { env } from './config/env';

async function startServer() {
  try {
    await verifyDbConnection();
    app.listen(env.port, () => {
      console.log(`Express API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to connect to MySQL:', err);
    process.exit(1);
  }
}

startServer();