// In-memory data store for Vercel (serverless-friendly)
// This file will store data that can be loaded at runtime

import { parse } from 'csv-parse/sync';
import { parseISO } from 'date-fns';

let cachedData = null;

// Helper function to parse CSV string
function parseCSVString(csvString) {
  try {
    const records = parse(csvString, {
      columns: true,
      skip_empty_lines: true,
      cast: (value, context) => {
        if (
          context.column === 'order_id' ||
          context.column === 'customer_id' ||
          context.column === 'quantity'
        ) {
          return parseInt(value, 10) || 0;
        }
        if (context.column === 'price') {
          return parseFloat(value) || 0;
        }
        return value;
      },
    });

    // Parse dates
    records.forEach(record => {
      if (record.date) {
        try {
          record.date = parseISO(record.date);
          if (record.time && record.date) {
            const [hours, minutes] = record.time.split(':').map(Number);
            record.datetime = new Date(record.date);
            if (!isNaN(hours) && !isNaN(minutes)) {
              record.datetime.setHours(hours || 0, minutes || 0, 0, 0);
            }
          }
        } catch (e) {
          // Keep original
        }
      }
    });

    return records;
  } catch (error) {
    console.error('Error parsing CSV:', error);
    return [];
  }
}

// Try to load data from file system (for local development)
async function loadFromFile() {
  try {
    const { readFileSync, existsSync } = await import('fs');
    const { join, dirname } = await import('path');
    const { fileURLToPath } = await import('url');

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const DATA_FILE = join(__dirname, '../data/orders.csv');

    if (existsSync(DATA_FILE)) {
      const fileContent = readFileSync(DATA_FILE, 'utf-8');
      return parseCSVString(fileContent);
    }
  } catch (error) {
    // File system not available (serverless)
    return null;
  }
  return null;
}

// Load default/fallback data
function getDefaultData() {
  // Generate sample data for Vercel deployment
  const foods = [
    'osh',
    "lag'mon",
    'shashlik',
    'manti',
    'somsa',
    'chuchvara',
    'salyanka',
    'borshch',
    "sho'rva",
    'tandir kabob',
    'pizza',
    'gamburger',
    'lavash',
    'donar',
    'salat',
    'desert',
    'tort',
    'choy',
    'kofe',
    'sok',
    'pepsi',
    'cola',
  ];

  const categories = {
    osh: 'Asosiy ovqat',
    "lag'mon": 'Asosiy ovqat',
    shashlik: 'Grill',
    manti: 'Asosiy ovqat',
    somsa: 'Fast food',
    chuchvara: 'Asosiy ovqat',
    salyanka: 'Suyuq ovqat',
    borshch: 'Suyuq ovqat',
    "sho'rva": 'Suyuq ovqat',
    'tandir kabob': 'Grill',
    pizza: 'Fast food',
    gamburger: 'Fast food',
    lavash: 'Fast food',
    donar: 'Fast food',
    salat: 'Salat',
    desert: 'Desert',
    tort: 'Desert',
    choy: 'Ichimlik',
    kofe: 'Ichimlik',
    sok: 'Ichimlik',
    pepsi: 'Ichimlik',
    cola: 'Ichimlik',
  };

  const priceRanges = {
    osh: [25000, 45000],
    "lag'mon": [20000, 35000],
    shashlik: [15000, 30000],
    manti: [15000, 25000],
    somsa: [5000, 12000],
    chuchvara: [18000, 28000],
    salyanka: [20000, 32000],
    borshch: [18000, 30000],
    "sho'rva": [20000, 35000],
    'tandir kabob': [30000, 50000],
    pizza: [40000, 80000],
    gamburger: [20000, 35000],
    lavash: [18000, 30000],
    donar: [15000, 28000],
    salat: [15000, 30000],
    desert: [10000, 25000],
    tort: [25000, 60000],
    choy: [3000, 8000],
    kofe: [8000, 20000],
    sok: [5000, 15000],
    pepsi: [5000, 12000],
    cola: [5000, 12000],
  };

  const orders = [];
  const today = new Date();
  let orderId = 1;

  // Generate 800+ orders (more realistic data)
  for (let i = 0; i < 600; i++) {
    const daysAgo = Math.floor(Math.random() * 90);
    const orderDate = new Date(today);
    orderDate.setDate(orderDate.getDate() - daysAgo);

    const numItems = Math.floor(Math.random() * 5) + 1;
    const customerId = Math.floor(Math.random() * 100) + 1;
    const hour = Math.floor(Math.random() * 14) + 8;
    const minute = Math.floor(Math.random() * 60);

    for (let j = 0; j < numItems; j++) {
      const foodName = foods[Math.floor(Math.random() * foods.length)];
      const [minPrice, maxPrice] = priceRanges[foodName] || [10000, 30000];
      const price =
        Math.floor(Math.random() * (maxPrice - minPrice + 1)) + minPrice;
      const quantity = Math.floor(Math.random() * 3) + 1;

      const dateStr = orderDate.toISOString().split('T')[0];
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute
        .toString()
        .padStart(2, '0')}`;

      try {
        const parsedDate = parseISO(dateStr);
        orders.push({
          order_id: orderId,
          customer_id: customerId,
          food_name: foodName,
          category: categories[foodName] || 'Asosiy ovqat',
          price: price,
          quantity: quantity,
          date: parsedDate,
          time: timeStr,
          datetime: null,
        });
      } catch (e) {
        // Skip if date parsing fails
      }
    }

    orderId++;
  }

  return orders;
}

export function setCachedData(data) {
  cachedData = data;
}

export function getCachedData() {
  return cachedData;
}

// Main function to load data
export async function loadData() {
  // Try cached data first
  if (cachedData && cachedData.length > 0) {
    return cachedData;
  }

  // Try to load from file system (local development)
  const fileData = await loadFromFile();
  if (fileData && fileData.length > 0) {
    setCachedData(fileData);
    return fileData;
  }

  // Use default/fallback data (for Vercel)
  const defaultData = getDefaultData();
  setCachedData(defaultData);
  return defaultData;
}
