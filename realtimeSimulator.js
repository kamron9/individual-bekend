import { parse } from 'csv-parse/sync';
import { format } from 'date-fns';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DATA_FILE = join(__dirname, 'data/orders.csv');

// Ovqatlar ro'yxati
const FOODS = {
  osh: { category: 'Asosiy ovqat', price_range: [25000, 45000] },
  "lag'mon": { category: 'Asosiy ovqat', price_range: [20000, 35000] },
  shashlik: { category: 'Grill', price_range: [15000, 30000] },
  manti: { category: 'Asosiy ovqat', price_range: [15000, 25000] },
  somsa: { category: 'Fast food', price_range: [5000, 12000] },
  chuchvara: { category: 'Asosiy ovqat', price_range: [18000, 28000] },
  salyanka: { category: 'Suyuq ovqat', price_range: [20000, 32000] },
  borshch: { category: 'Suyuq ovqat', price_range: [18000, 30000] },
  "sho'rva": { category: 'Suyuq ovqat', price_range: [20000, 35000] },
  'tandir kabob': { category: 'Grill', price_range: [30000, 50000] },
  pizza: { category: 'Fast food', price_range: [40000, 80000] },
  salat: { category: 'Salat', price_range: [15000, 30000] },
  choy: { category: 'Ichimlik', price_range: [3000, 8000] },
  kofe: { category: 'Ichimlik', price_range: [8000, 20000] },
};

const CUSTOMERS = Array.from({ length: 100 }, (_, i) => i + 1);

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function loadExistingData() {
  if (!existsSync(DATA_FILE)) {
    return [];
  }

  try {
    const fileContent = readFileSync(DATA_FILE, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      cast: (value, context) => {
        if (
          context.column === 'order_id' ||
          context.column === 'customer_id' ||
          context.column === 'quantity'
        ) {
          return parseInt(value, 10);
        }
        if (context.column === 'price') {
          return parseFloat(value);
        }
        return value;
      },
    });

    return records;
  } catch (error) {
    console.error('Error loading data:', error);
    return [];
  }
}

function getNextOrderId(orders) {
  if (orders.length === 0) {
    return 1;
  }
  return Math.max(...orders.map(o => o.order_id)) + 1;
}

function addNewOrder(orders) {
  const now = new Date();
  const orderId = getNextOrderId(orders);
  const customerId = CUSTOMERS[getRandomInt(0, CUSTOMERS.length - 1)];

  // Select food randomly
  const foodNames = Object.keys(FOODS);
  const foodName = foodNames[getRandomInt(0, foodNames.length - 1)];
  const foodInfo = FOODS[foodName];
  const [minPrice, maxPrice] = foodInfo.price_range;
  const price = getRandomInt(minPrice, maxPrice);

  // Always add quantity 1 for real-time updates (as requested)
  const quantity = 1;

  const hour = getRandomInt(8, 22);
  const minute = getRandomInt(0, 59);
  const time = `${hour.toString().padStart(2, '0')}:${minute
    .toString()
    .padStart(2, '0')}`;

  const newOrder = {
    order_id: orderId,
    customer_id: customerId,
    food_name: foodName,
    category: foodInfo.category,
    price: price,
    quantity: quantity,
    date: format(now, 'yyyy-MM-dd'),
    time: time,
  };

  orders.push(newOrder);
  return orders;
}

function saveData(orders) {
  const headers =
    'order_id,customer_id,food_name,category,price,quantity,date,time\n';
  const csvRows = orders.map(
    order =>
      `${order.order_id},${order.customer_id},"${order.food_name}",${order.category},${order.price},${order.quantity},${order.date},${order.time}`
  );

  const csvContent = headers + csvRows.join('\n');
  writeFileSync(DATA_FILE, csvContent, 'utf-8');
}

function main() {
  console.log('🔄 Real-time buyurtma simulyatsiyasi ishga tushdi...');
  console.log("⏱️  Har 5 sekundda yangi buyurtma qo'shiladi");
  console.log("⏹️  To'xtatish uchun Ctrl+C bosing\n");

  let orders = loadExistingData();

  const interval = setInterval(() => {
    try {
      orders = addNewOrder(orders);
      const latestOrder = orders[orders.length - 1];
      console.log(
        `✅ Yangi buyurtma qo'shildi: Order #${latestOrder.order_id}, ` +
          `${latestOrder.food_name} (${latestOrder.category}), ` +
          `Quantity: ${
            latestOrder.quantity
          }, ${latestOrder.price.toLocaleString('uz-UZ')} so'm`
      );
      saveData(orders);
    } catch (error) {
      console.error('Error adding order:', error);
    }
  }, 3000); // 3 sekundda yangi buyurtma qo'shiladi (tezroq real-time yangilanishlar uchun)

  // Handle shutdown
  process.on('SIGINT', () => {
    clearInterval(interval);
    console.log("\n\n⏹️  Simulyatsiya to'xtatildi");
    const uniqueOrders = new Set(orders.map(o => o.order_id));
    const totalRevenue = orders.reduce(
      (sum, o) => sum + o.price * o.quantity,
      0
    );
    console.log(`📊 Jami buyurtmalar: ${uniqueOrders.size} ta`);
    console.log(
      `💰 Umumiy daromad: ${totalRevenue.toLocaleString('uz-UZ')} so'm`
    );
    process.exit(0);
  });
}

main();
