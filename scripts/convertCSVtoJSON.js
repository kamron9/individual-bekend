// Script to convert CSV to JSON for Vercel deployment
import { parse } from 'csv-parse/sync';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CSV_FILE = join(__dirname, '../data/orders.csv');
const JSON_FILE = join(__dirname, '../data/orders.json');

function convertCSVtoJSON() {
  try {
    if (!existsSync(CSV_FILE)) {
      console.error('CSV file not found:', CSV_FILE);
      return;
    }

    console.log('Converting CSV to JSON...');
    const fileContent = readFileSync(CSV_FILE, 'utf-8');

    const records = parse(fileContent, {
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

    writeFileSync(JSON_FILE, JSON.stringify(records, null, 2), 'utf-8');
    console.log(`✅ Converted ${records.length} records to JSON`);
    console.log(`📁 Output: ${JSON_FILE}`);
  } catch (error) {
    console.error('Error converting CSV to JSON:', error);
  }
}

convertCSVtoJSON();
