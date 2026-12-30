// Date maths for FoodDex. AI only READS the date; this plain code does the counting,
// because AI models can make mistakes in calculations.
const DAY = 86_400_000;

/** Today's date in India as YYYY-MM-DD. */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** "2026-01-28" -> Date. Returns null for anything that is not a real date (like 2026-02-31). */
export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
}

function addShelfLife(made, amount, unit) {
  const date = new Date(made);
  if (unit === 'days') {
    date.setUTCDate(date.getUTCDate() + amount);
  } else {
    const day = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + amount);
    if (date.getUTCDate() !== day) date.setUTCDate(0); // 31 Aug + 6 months = 28 Feb, not 3 Mar
  }
  return date;
}

/** Returns { state, date, daysLeft, label }. state: unknown | expired | soon | ok */
export function checkExpiry(food, today = todayInIndia()) {
  let expiry = parseDate(food.expiryDate);
  let calculated = false;
  const made = parseDate(food.madeDate);
  if (!expiry && made && food.shelfLife > 0 && ['days', 'months'].includes(food.shelfLifeUnit)) {
    expiry = addShelfLife(made, food.shelfLife, food.shelfLifeUnit);
    calculated = true;
  }
  if (!expiry) return { state: 'unknown', date: null, daysLeft: null, label: 'No readable date' };

  const daysLeft = Math.round((expiry - parseDate(today)) / DAY);
  const days = (n) => `${n} day${n === 1 ? '' : 's'}`;
  const label = daysLeft < 0 ? `Date passed ${days(-daysLeft)} ago` : daysLeft === 0 ? 'Last day is today' : `${days(daysLeft)} left`;
  const state = daysLeft < 0 ? 'expired' : daysLeft <= 7 ? 'soon' : 'ok';
  return { state, date: expiry.toISOString().slice(0, 10), daysLeft, label, calculated };
}
