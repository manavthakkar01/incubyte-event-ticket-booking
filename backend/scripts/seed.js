/**
 * Seeds an admin, a demo user and upcoming sample events into MongoDB.
 * Safe to run repeatedly: users are matched by email and events by event code,
 * so nothing is duplicated. Seat counts of existing events are left untouched
 * so re-seeding never wipes out real bookings.
 *
 * Credentials come from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_USER_EMAIL /
 * SEED_USER_PASSWORD. Outside production, documented development defaults are used
 * if they are unset; in production the admin variables are mandatory and no demo user is created.
 */
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config();
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const { User, Event } = require('../src/models');

const isProduction = process.env.NODE_ENV === 'production';

const DEV_DEFAULTS = {
  adminEmail: 'admin@eventflow.dev',
  adminPassword: 'Admin@12345',
  userEmail: 'user@eventflow.dev',
  userPassword: 'User@12345',
};

const readCredentials = () => {
  const env = process.env;
  if (isProduction && (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD)) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in production');
  }
  return {
    adminEmail: (env.SEED_ADMIN_EMAIL || DEV_DEFAULTS.adminEmail).toLowerCase(),
    adminPassword: env.SEED_ADMIN_PASSWORD || DEV_DEFAULTS.adminPassword,
    userEmail: (env.SEED_USER_EMAIL || DEV_DEFAULTS.userEmail).toLowerCase(),
    userPassword: env.SEED_USER_PASSWORD || DEV_DEFAULTS.userPassword,
  };
};

/** `hour` is IST (UTC+05:30), e.g. 19:00 IST = 13:30 UTC. */
const daysFromNow = (days, hour = 19) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour - 6, 30, 0, 0);
  return date;
};

const SAMPLE_EVENTS = [
  {
    code: 'ARIJIT-LIVE-26',
    name: 'Arijit Singh Live in Concert',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'CONCERT',
    days: 12,
    price: 2499,
    seats: 500,
  },
  {
    code: 'REACT-CONF-IN',
    name: 'React India Conference',
    venue: 'Bangalore International Exhibition Centre',
    category: 'CONFERENCE',
    days: 20,
    price: 3999,
    seats: 300,
    hour: 10,
  },
  {
    code: 'IPL-MI-CSK',
    name: 'Mumbai Indians vs Chennai Super Kings',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'SPORTS',
    days: 30,
    price: 1800,
    seats: 1200,
  },
  {
    code: 'MUGHAL-E-AZAM',
    name: 'Mughal-e-Azam: The Musical',
    venue: 'NCPA Grand Theatre, Mumbai',
    category: 'THEATRE',
    days: 9,
    price: 1500,
    seats: 150,
  },
  {
    code: 'STANDUP-AHM',
    name: 'Stand-up Night: Laugh Riot',
    venue: 'Ahmedabad Management Association',
    category: 'COMEDY',
    days: 5,
    price: 799,
    seats: 80,
    hour: 20,
  },
  {
    code: 'SUNBURN-GOA',
    name: 'Sunburn Festival Goa',
    venue: 'Vagator Beach, Goa',
    category: 'FESTIVAL',
    days: 45,
    price: 4500,
    seats: 2000,
    hour: 16,
  },
  {
    code: 'TDD-WORKSHOP',
    name: 'Test-Driven Development Hands-on Workshop',
    venue: 'Incubyte Office, Ahmedabad',
    category: 'WORKSHOP',
    days: 15,
    price: 0,
    seats: 40,
    hour: 10,
  },
  {
    code: 'JAZZ-PUNE-01',
    name: 'Jazz by the Lake',
    venue: 'Pune Lake Amphitheatre',
    category: 'CONCERT',
    days: 18,
    price: 999.5,
    seats: 3,
  },
  {
    code: 'ISL-FINAL-26',
    name: 'ISL Final Watch Party',
    venue: 'Jawaharlal Nehru Stadium, Kochi',
    category: 'SPORTS',
    days: 25,
    price: 650,
    seats: 0,
  },
  {
    code: 'AI-SUMMIT-26',
    name: 'AI Product Builders Summit',
    venue: 'HICC, Hyderabad',
    category: 'CONFERENCE',
    days: 35,
    price: 5999,
    seats: 250,
    hour: 9,
  },
];

/** Creates or updates a user by email. Saving triggers the bcrypt pre-save hook. */
const upsertUser = async ({ name, email, password, role }) => {
  const user = (await User.findOne({ email })) ?? new User({ email });
  user.set({ name, password, role });
  await user.save();
};

const upsertEvent = (sample) =>
  Event.updateOne(
    { eventCode: sample.code },
    {
      $set: {
        name: sample.name,
        venue: sample.venue,
        category: sample.category,
        date: daysFromNow(sample.days, sample.hour),
        price: sample.price,
      },
      $setOnInsert: {
        eventCode: sample.code,
        totalSeats: sample.seats,
        availableSeats: sample.seats,
      },
    },
    { upsert: true, runValidators: true },
  );

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. Copy .env.example to .env first.');
  const credentials = readCredentials();

  await connectDatabase(uri);

  await upsertUser({
    name: 'EventFlow Admin',
    email: credentials.adminEmail,
    password: credentials.adminPassword,
    role: 'ADMIN',
  });
  if (!isProduction) {
    await upsertUser({
      name: 'Demo User',
      email: credentials.userEmail,
      password: credentials.userPassword,
      role: 'USER',
    });
  }
  for (const sample of SAMPLE_EVENTS) {
    await upsertEvent(sample);
  }

  console.log(
    `Seeded admin (${credentials.adminEmail})${isProduction ? '' : `, demo user (${credentials.userEmail})`} and ${SAMPLE_EVENTS.length} events.`,
  );
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
