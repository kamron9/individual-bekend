import { parseISO } from 'date-fns';
import { loadData as loadDataFromStore } from './dataStore.js';

// Main data loader - uses dataStore for Vercel compatibility
export async function loadData() {
  try {
    const records = await loadDataFromStore();

    // Ensure all dates are Date objects
    records.forEach(record => {
      if (record.date && typeof record.date === 'string') {
        try {
          record.date = parseISO(record.date);
          if (record.time && record.date) {
            const [hours, minutes] = record.time.split(':').map(Number);
            record.datetime = new Date(record.date);
            if (!isNaN(hours) && !isNaN(minutes)) {
              record.datetime.setHours(hours || 0, minutes || 0, 0, 0);
            }
          }
        } catch (dateError) {
          // Keep original
        }
      }
    });

    return records || [];
  } catch (error) {
    console.error('Error loading data:', error);
    return [];
  }
}

export function calculateRevenue(records) {
  return records.reduce((sum, record) => {
    return sum + record.price * record.quantity;
  }, 0);
}

export function uniqueValues(records, key) {
  return [...new Set(records.map(r => r[key]))];
}

export function groupBy(records, key) {
  const grouped = {};
  records.forEach(record => {
    const value = record[key];
    if (!grouped[value]) {
      grouped[value] = [];
    }
    grouped[value].push(record);
  });
  return grouped;
}

export function sumByGroup(records, groupKey, valueKey, sumKey = 'quantity') {
  const grouped = groupBy(records, groupKey);
  const result = [];

  Object.keys(grouped).forEach(key => {
    const group = grouped[key];
    const sum = group.reduce((acc, record) => {
      if (valueKey === 'revenue') {
        return acc + record.price * record[sumKey];
      }
      return acc + (record[sumKey] || 0);
    }, 0);

    result.push({
      [groupKey]: key,
      [valueKey]: sum,
    });
  });

  return result;
}

export function filterData(records, filters) {
  let filtered = [...records];

  if (filters.start_date) {
    const startDate = parseISO(filters.start_date);
    filtered = filtered.filter(r => {
      const recordDate = r.date instanceof Date ? r.date : parseISO(r.date);
      return recordDate >= startDate;
    });
  }

  if (filters.end_date) {
    const endDate = parseISO(filters.end_date);
    filtered = filtered.filter(r => {
      const recordDate = r.date instanceof Date ? r.date : parseISO(r.date);
      return recordDate <= endDate;
    });
  }

  if (filters.category) {
    filtered = filtered.filter(r => r.category === filters.category);
  }

  if (filters.min_price) {
    const minPrice = parseFloat(filters.min_price);
    filtered = filtered.filter(r => r.price >= minPrice);
  }

  if (filters.max_price) {
    const maxPrice = parseFloat(filters.max_price);
    filtered = filtered.filter(r => r.price <= maxPrice);
  }

  return filtered;
}
