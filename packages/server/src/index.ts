import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { serverConfig } from './config.js';
import { initializeDatabase } from './db/schema.js';
import { modelsRouter } from './routes/models.js';
import { researchRouter } from './routes/research.js';
import { filesRouter } from './routes/files.js';
import { settingsRouter } from './routes/settings.js';
import { errorHandler } from './middleware/error-handler.js';
import { setupWebSocket } from './websocket/handler.js';
import { clearExpiredCache } from './cache/url-cache.js';

// Initialize database
initializeDatabase();

// Clean up expired cache entries on startup
const cleared = clearExpiredCache();
if (cleared > 0) {
  console.log(`Cleared ${cleared} expired cache entries`);
}

const app = express();
const httpServer = createServer(app);

app.use(cors());
app.use(express.json());

// Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api', modelsRouter);
app.use('/api', researchRouter);
app.use('/api', filesRouter);
app.use('/api', settingsRouter);

// Error handler
app.use(errorHandler);

// WebSocket
setupWebSocket(httpServer);

httpServer.listen(serverConfig.port, () => {
  console.log(`Deep Research server running on port ${serverConfig.port}`);
  console.log(`WebSocket available at ws://localhost:${serverConfig.port}/ws`);
});

export { httpServer as server };
