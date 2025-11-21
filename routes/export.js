import express from 'express';
import { loadData, filterData } from '../utils/dataLoader.js';
import XLSX from 'xlsx';
import { format } from 'date-fns';

const router = express.Router();

router.get('/excel', async (req, res) => {
  try {
    const { start_date, end_date, category } = req.query;

    let data = await loadData();

    if (data.length === 0) {
      return res.status(404).json({ error: 'No data available' });
    }

    // Apply filters
    const filters = {};
    if (start_date) filters.start_date = start_date;
    if (end_date) filters.end_date = end_date;
    if (category) filters.category = category;

    data = filterData(data, filters);

    // Prepare data for Excel
    const excelData = data.map(record => ({
      'Order ID': record.order_id,
      'Customer ID': record.customer_id,
      'Food Name': record.food_name,
      'Category': record.category,
      'Price': record.price,
      'Quantity': record.quantity,
      'Total': record.price * record.quantity,
      'Date': record.date instanceof Date 
        ? format(record.date, 'yyyy-MM-dd')
        : record.date,
      'Time': record.time,
    }));

    // Create workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelData);

    // Style header row
    const headerStyle = {
      font: { bold: true, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '366092' } },
    };

    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: C });
      if (!ws[cellAddress]) continue;
      ws[cellAddress].s = headerStyle;
    }

    XLSX.utils.book_append_sheet(wb, ws, 'Orders');

    // Generate buffer
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Disposition',
      'attachment; filename=orders.xlsx'
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.send(buffer);
  } catch (error) {
    console.error('Error exporting Excel:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

