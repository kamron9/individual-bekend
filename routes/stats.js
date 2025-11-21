import {
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns';
import express from 'express';
import {
  calculateRevenue,
  groupBy,
  loadData,
  uniqueValues,
} from '../utils/dataLoader.js';

const router = express.Router();

// Overview statistics
router.get('/overview', async (req, res) => {
  try {
    const data = await loadData();

    if (data.length === 0) {
      return res.json({
        total_orders: 0,
        total_revenue: 0,
        average_check: 0,
        total_customers: 0,
        most_popular_food: '',
        total_items: 0,
      });
    }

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

    res.json({
      total_orders: totalOrders,
      total_revenue: totalRevenue,
      average_check: averageCheck,
      total_customers: totalCustomers,
      most_popular_food: mostPopularFood,
      total_items: totalItems,
    });
  } catch (error) {
    console.error('Error in overview stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Top foods
router.get('/top-foods', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const data = await loadData();

    if (data.length === 0) {
      return res.json([]);
    }

    const foodGroups = groupBy(data, 'food_name');
    const topFoods = [];

    Object.keys(foodGroups).forEach(foodName => {
      const group = foodGroups[foodName];
      const quantity = group.reduce((sum, r) => sum + r.quantity, 0);
      const revenue = group.reduce((sum, r) => sum + r.price * r.quantity, 0);
      // Get category from first record (all records of same food have same category)
      const category = group.length > 0 ? group[0].category : '';

      topFoods.push({
        food_name: foodName,
        category: category,
        quantity: quantity,
        revenue: revenue,
      });
    });

    topFoods.sort((a, b) => b.quantity - a.quantity);
    res.json(topFoods.slice(0, limit));
  } catch (error) {
    console.error('Error in top foods:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Category analysis
router.get('/category-analysis', async (req, res) => {
  try {
    const data = await loadData();

    if (data.length === 0) {
      return res.json([]);
    }

    const categoryGroups = groupBy(data, 'category');
    const categoryStats = [];
    let totalRevenue = 0;

    Object.keys(categoryGroups).forEach(category => {
      const group = categoryGroups[category];
      const quantity = group.reduce((sum, r) => sum + r.quantity, 0);
      const revenue = group.reduce((sum, r) => sum + r.price * r.quantity, 0);
      const orders = uniqueValues(group, 'order_id').length;

      totalRevenue += revenue;

      categoryStats.push({
        category,
        quantity,
        orders,
        revenue,
      });
    });

    // Calculate percentage
    categoryStats.forEach(stat => {
      stat.percentage =
        totalRevenue > 0 ? ((stat.revenue / totalRevenue) * 100).toFixed(2) : 0;
    });

    res.json(categoryStats);
  } catch (error) {
    console.error('Error in category analysis:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Time trend
router.get('/time-trend', async (req, res) => {
  try {
    const period = req.query.period || 'daily';
    const data = await loadData();

    if (data.length === 0) {
      return res.json([]);
    }

    const periodGroups = {};

    data.forEach(record => {
      const date =
        record.date instanceof Date ? record.date : parseISO(record.date);
      let periodKey;

      switch (period) {
        case 'daily':
          periodKey = format(date, 'yyyy-MM-dd');
          break;
        case 'weekly':
          periodKey = format(
            startOfWeek(date, { weekStartsOn: 1 }),
            'yyyy-MM-dd'
          );
          break;
        case 'monthly':
          periodKey = format(startOfMonth(date), 'yyyy-MM');
          break;
        case 'yearly':
          periodKey = format(startOfYear(date), 'yyyy');
          break;
        default:
          periodKey = format(date, 'yyyy-MM-dd');
      }

      if (!periodGroups[periodKey]) {
        periodGroups[periodKey] = {
          period: periodKey,
          revenue: 0,
          orders: new Set(),
          items: 0,
        };
      }

      periodGroups[periodKey].revenue += record.price * record.quantity;
      periodGroups[periodKey].orders.add(record.order_id);
      periodGroups[periodKey].items += record.quantity;
    });

    const trend = Object.keys(periodGroups)
      .sort()
      .map(key => ({
        period: key,
        revenue: periodGroups[key].revenue,
        orders: periodGroups[key].orders.size,
        items: periodGroups[key].items,
      }));

    res.json(trend);
  } catch (error) {
    console.error('Error in time trend:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Heatmap
router.get('/heatmap', async (req, res) => {
  try {
    const data = await loadData();

    if (data.length === 0) {
      return res.json({
        data: [],
        hours: [],
        days: [],
      });
    }

    const daysOrder = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    const heatmapData = {};

    // Initialize heatmap
    daysOrder.forEach(day => {
      heatmapData[day] = {};
      for (let hour = 0; hour < 24; hour++) {
        heatmapData[day][hour] = 0;
      }
    });

    // Fill heatmap
    data.forEach(record => {
      const date =
        record.date instanceof Date ? record.date : parseISO(record.date);
      const dayOfWeek = format(date, 'EEEE'); // Full day name
      const timeParts = record.time.split(':');
      const hour = parseInt(timeParts[0], 10);

      if (
        heatmapData[dayOfWeek] &&
        heatmapData[dayOfWeek][hour] !== undefined
      ) {
        heatmapData[dayOfWeek][hour] += record.quantity;
      }
    });

    // Get all hours that have data
    const hoursSet = new Set();
    data.forEach(record => {
      const timeParts = record.time.split(':');
      hoursSet.add(parseInt(timeParts[0], 10));
    });
    const hours = Array.from(hoursSet).sort((a, b) => a - b);

    // Create matrix
    const matrix = daysOrder.map(day => {
      return hours.map(hour => heatmapData[day][hour] || 0);
    });

    res.json({
      data: matrix,
      hours: hours,
      days: daysOrder,
    });
  } catch (error) {
    console.error('Error in heatmap:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Customer analysis
router.get('/customer-analysis', async (req, res) => {
  try {
    const data = await loadData();

    if (data.length === 0) {
      return res.json({
        top_customers: [],
        avg_order_value: 0,
        repeat_rate: 0,
      });
    }

    const customerGroups = groupBy(data, 'customer_id');
    const customerStats = [];
    const orderTotals = {};

    // Calculate order totals for average order value
    data.forEach(record => {
      if (!orderTotals[record.order_id]) {
        orderTotals[record.order_id] = 0;
      }
      orderTotals[record.order_id] += record.price * record.quantity;
    });

    const avgOrderValue =
      Object.values(orderTotals).reduce((sum, val) => sum + val, 0) /
      (Object.keys(orderTotals).length || 1);

    // Calculate customer statistics
    Object.keys(customerGroups).forEach(customerId => {
      const group = customerGroups[customerId];
      const orders = uniqueValues(group, 'order_id');
      const revenue = group.reduce((sum, r) => sum + r.price * r.quantity, 0);

      customerStats.push({
        customer_id: parseInt(customerId, 10),
        orders: orders.length,
        revenue: revenue,
      });
    });

    customerStats.sort((a, b) => b.orders - a.orders);

    // Calculate repeat rate
    const totalCustomers = customerStats.length;
    const repeatCustomers = customerStats.filter(c => c.orders > 1).length;
    const repeatRate =
      totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;

    res.json({
      top_customers: customerStats.slice(0, 10),
      avg_order_value: avgOrderValue,
      repeat_rate: repeatRate,
    });
  } catch (error) {
    console.error('Error in customer analysis:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
