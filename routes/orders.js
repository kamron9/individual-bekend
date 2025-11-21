import express from 'express';
import { loadData, filterData } from '../utils/dataLoader.js';
import { format } from 'date-fns';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const {
      start_date,
      end_date,
      category,
      min_price,
      max_price,
      limit = 100,
    } = req.query;

    let data = await loadData();

    if (data.length === 0) {
      return res.json([]);
    }

    // Apply filters
    const filters = {};
    if (start_date) filters.start_date = start_date;
    if (end_date) filters.end_date = end_date;
    if (category) filters.category = category;
    if (min_price) filters.min_price = min_price;
    if (max_price) filters.max_price = max_price;

    data = filterData(data, filters);

    // Format dates for response
    data = data.slice(0, parseInt(limit)).map(record => ({
      ...record,
      date: record.date instanceof Date 
        ? format(record.date, 'yyyy-MM-dd')
        : record.date,
    }));

    res.json(data);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
