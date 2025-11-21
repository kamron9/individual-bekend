import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { format, subDays } from 'date-fns';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DATA_FILE = join(__dirname, 'data/orders.csv');

// Uzbek va Rus tilida ovqatlar ro'yxati
const FOODS = {
  uzbek: {
    osh: { category: 'Asosiy ovqat', price_range: [25000, 45000] },
    'lag\'mon': { category: 'Asosiy ovqat', price_range: [20000, 35000] },
    shashlik: { category: 'Grill', price_range: [15000, 30000] },
    manti: { category: 'Asosiy ovqat', price_range: [15000, 25000] },
    somsa: { category: 'Fast food', price_range: [5000, 12000] },
    chuchvara: { category: 'Asosiy ovqat', price_range: [18000, 28000] },
    salyanka: { category: 'Suyuq ovqat', price_range: [20000, 32000] },
    borshch: { category: 'Suyuq ovqat', price_range: [18000, 30000] },
    'sho\'rva': { category: 'Suyuq ovqat', price_range: [20000, 35000] },
    'tandir kabob': { category: 'Grill', price_range: [30000, 50000] },
    qovurma: { category: 'Asosiy ovqat', price_range: [25000, 40000] },
    qutulama: { category: 'Asosiy ovqat', price_range: [22000, 38000] },
    xonim: { category: 'Asosiy ovqat', price_range: [20000, 35000] },
    gamburger: { category: 'Fast food', price_range: [20000, 35000] },
    lavash: { category: 'Fast food', price_range: [18000, 30000] },
    donar: { category: 'Fast food', price_range: [15000, 28000] },
    pizza: { category: 'Fast food', price_range: [40000, 80000] },
    salat: { category: 'Salat', price_range: [15000, 30000] },
    desert: { category: 'Desert', price_range: [10000, 25000] },
    tort: { category: 'Desert', price_range: [25000, 60000] },
    choy: { category: 'Ichimlik', price_range: [3000, 8000] },
    kofe: { category: 'Ichimlik', price_range: [8000, 20000] },
    sok: { category: 'Ichimlik', price_range: [5000, 15000] },
    pepsi: { category: 'Ichimlik', price_range: [5000, 12000] },
    cola: { category: 'Ichimlik', price_range: [5000, 12000] },
  },
  russian: {
    'борщ': { category: 'Suyuq ovqat', price_range: [18000, 30000] },
    'щи': { category: 'Suyuq ovqat', price_range: [15000, 25000] },
    'пельмени': { category: 'Asosiy ovqat', price_range: [20000, 35000] },
    'шашлык': { category: 'Grill', price_range: [20000, 40000] },
    'салат оливье': { category: 'Salat', price_range: [15000, 30000] },
    'греческий салат': { category: 'Salat', price_range: [18000, 32000] },
    'стейк': { category: 'Grill', price_range: [40000, 70000] },
    'рыба': { category: 'Asosiy ovqat', price_range: [30000, 60000] },
    'курица': { category: 'Asosiy ovqat', price_range: [25000, 45000] },
  },
};

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateOrders(numOrders = 500) {
  const allFoods = { ...FOODS.uzbek, ...FOODS.russian };
  const foodNames = Object.keys(allFoods);
  const customers = Array.from({ length: 100 }, (_, i) => i + 1);
  const endDate = new Date();
  const startDate = subDays(endDate, 90);

  const orders = [];
  let orderId = 1;

  // Generate dates
  const dates = [];
  for (let i = 0; i < numOrders; i++) {
    const randomDays = getRandomInt(0, 90);
    const date = subDays(endDate, randomDays);
    dates.push(date);
  }
  dates.sort((a, b) => a - b);

  dates.forEach(date => {
    const numOrdersToday = getRandomInt(1, 15);

    for (let j = 0; j < numOrdersToday && orderId <= numOrders; j++) {
      const hour = getRandomInt(8, 22);
      const minute = getRandomInt(0, 59);
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

      // Customer selection (30% repeat customers)
      let customerId;
      if (Math.random() < 0.3) {
        customerId = customers[getRandomInt(0, 29)]; // Top 30 customers
      } else {
        customerId = customers[getRandomInt(0, customers.length - 1)];
      }

      // Number of items per order
      const numItems = getRandomInt(1, 5);

      for (let k = 0; k < numItems; k++) {
        const foodName = foodNames[getRandomInt(0, foodNames.length - 1)];
        const foodInfo = allFoods[foodName];
        const [minPrice, maxPrice] = foodInfo.price_range;
        const price = getRandomInt(minPrice, maxPrice);
        const quantity = getRandomInt(1, 3);

        orders.push({
          order_id: orderId,
          customer_id: customerId,
          food_name: foodName,
          category: foodInfo.category,
          price: price,
          quantity: quantity,
          date: format(date, 'yyyy-MM-dd'),
          time: time,
        });
      }

      orderId++;
      if (orderId > numOrders) break;
    }
  });

  return orders;
}

// Main function
function main() {
  const numOrders = parseInt(process.argv[2]) || 600;

  console.log('🔄 Sintetik ma\'lumotlar yaratilmoqda...');

  // Ensure data directory exists
  mkdirSync(dirname(DATA_FILE), { recursive: true });

  // Generate orders
  const orders = generateOrders(numOrders);

  // Create CSV content
  const headers = 'order_id,customer_id,food_name,category,price,quantity,date,time\n';
  const csvRows = orders.map(order => 
    `${order.order_id},${order.customer_id},"${order.food_name}",${order.category},${order.price},${order.quantity},${order.date},${order.time}`
  );

  const csvContent = headers + csvRows.join('\n');

  // Write to file
  writeFileSync(DATA_FILE, csvContent, 'utf-8');

  // Calculate statistics
  const uniqueOrders = new Set(orders.map(o => o.order_id));
  const uniqueCustomers = new Set(orders.map(o => o.customer_id));
  const uniqueFoods = new Set(orders.map(o => o.food_name));
  const totalRevenue = orders.reduce((sum, o) => sum + (o.price * o.quantity), 0);

  console.log(`✅ ${orders.length} qatorli dataset yaratildi!`);
  console.log(`📊 Buyurtmalar soni: ${uniqueOrders.size}`);
  console.log(`👥 Mijozlar soni: ${uniqueCustomers.size}`);
  console.log(`🍽️  Ovqat turlari: ${uniqueFoods.size}`);
  console.log(`💰 Umumiy daromad: ${totalRevenue.toLocaleString('uz-UZ')} so'm`);
  console.log('✅ Tugadi!');
}

main();

