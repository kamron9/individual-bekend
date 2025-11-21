import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import eventsRoutes from './routes/events.js';
import exportRoutes from './routes/export.js';
import ordersRoutes from './routes/orders.js';
import statsRoutes from './routes/stats.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(
  cors({
    origin: [
      'http://localhost:3000',
      'http://localhost:5173',
      'https://individual-front.vercel.app',
    ],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Restaurant Order Analytics API',
    version: '1.0.0',
    platform: 'Node.js/Express',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/stats', statsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/categories', async (req, res) => {
  try {
    const { loadData } = await import('./utils/dataLoader.js');
    const data = await loadData();

    if (data.length === 0) {
      return res.json([]);
    }

    const categories = [...new Set(data.map(item => item.category))];
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Only listen in local development, not in Vercel
if (process.env.VERCEL === undefined) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Restaurant Analytics API v1.0.0`);
  });
}

export default app;
