import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('❌ DATABASE_URL is required');
  console.error('Please set DATABASE_URL in your .env file or environment variables');
  console.error(
    'Example: DATABASE_URL=postgresql://postgres:postgres@localhost:5432/flow_assessment?sslmode=disable',
  );
  process.exit(1);
}

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client);

async function runMigrations() {
  console.log('🔄 Running migrations...');
  try {
    await migrate(db, { migrationsFolder: './drizzle' });
    console.log('✅ Migrations completed successfully');
  } catch (err: any) {
    if (err.code === 'ECONNREFUSED') {
      console.error('❌ Cannot connect to PostgreSQL database');
      console.error('Please ensure PostgreSQL is running:');
      console.error('  docker-compose up -d postgres');
      console.error('Or start your local PostgreSQL service');
      console.error('');
      console.error('Connection string:', connectionString!.replace(/:[^:@]+@/, ':****@'));
    } else {
      console.error('❌ Migration failed:', err.message || err);
    }
    throw err;
  } finally {
    await client.end();
  }
}

runMigrations().catch(() => {
  process.exit(1);
});
