import express from 'express';
import {
  calculateRevenue,
  groupBy,
  loadData,
  uniqueValues,
} from '../utils/dataLoader.js';

const router = express.Router();

// Server-Sent Events for real-time updates
router.get('/stream', (req, res) => {
  // Set headers for SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const sendUpdate = async () => {
    try {
      const data = await loadData();

      let stats = {
        total_orders: 0,
        total_revenue: 0,
        average_check: 0,
        total_customers: 0,
        most_popular_food: '',
        total_items: 0,
      };

      if (data.length > 0) {
        const totalRevenue = calculateRevenue(data);
        const uniqueOrders = uniqueValues(data, 'order_id');
        const uniqueCustomers = uniqueValues(data, 'customer_id');
        const totalOrders = uniqueOrders.length;
        const totalCustomers = uniqueCustomers.length;
        const averageCheck = totalOrders > 0 ? totalRevenue / totalOrders : 0;
        const totalItems = data.reduce((sum, r) => sum + r.quantity, 0);

        // Most popular food
        const foodGroups = groupBy(data, 'food_name');
        let mostPopularFood = '';
        let maxQuantity = 0;

        Object.keys(foodGroups).forEach(foodName => {
          const quantity = foodGroups[foodName].reduce(
            (sum, r) => sum + r.quantity,
            0
          );
          if (quantity > maxQuantity) {
            maxQuantity = quantity;
            mostPopularFood = foodName;
          }
        });

        stats = {
          total_orders: totalOrders,
          total_revenue: totalRevenue,
          average_check: averageCheck,
          total_customers: totalCustomers,
          most_popular_food: mostPopularFood,
          total_items: totalItems,
        };
      }

      const eventData = {
        timestamp: new Date().toISOString(),
        stats: stats,
      };

      res.write(`data: ${JSON.stringify(eventData)}\n\n`);
    } catch (error) {
      console.error('Error in SSE stream:', error);
      res.write(
        `data: ${JSON.stringify({ error: 'Error fetching data' })}\n\n`
      );
    }
  };

  // Send initial update
  sendUpdate();

  // Send updates every 3 seconds for faster real-time updates
  const interval = setInterval(() => {
    if (!res.writableEnded) {
      sendUpdate();
    } else {
      clearInterval(interval);
    }
  }, 5000);

  // Clean up on client disconnect
  req.on('close', () => {
    clearInterval(interval);
    res.end();
  });
});

export default router;
