import pg from 'pg';

const { Pool } = pg;

let pool;

function getPool() {
  const connectionString =
    process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('Missing NETLIFY_DATABASE_URL environment variable');
  }

  if (!pool) {
    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1');

    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }

  return pool;
}

export default async (request) => {
  try {
    const db = getPool();

    if (request.method === 'GET') {
      const { rows } = await db.query(
        `SELECT id, unit_number, floor, rent_amount, status
         FROM units
         ORDER BY id ASC`
      );
      return Response.json(rows);
    }

    if (request.method === 'POST') {
      const { unit_number, floor, rent_amount, status } = await request.json();

      if (!unit_number || rent_amount === undefined || rent_amount === null || rent_amount === '') {
        return Response.json(
          { error: 'unit_number and rent_amount are required' },
          { status: 400 }
        );
      }

      const numericFloor =
        floor === undefined || floor === null || floor === '' ? 1 : Number(floor);
      const numericRent = Number(rent_amount);
      const unitStatus = status || 'vacant';

      const { rows } = await db.query(
        `INSERT INTO units (unit_number, floor, rent_amount, status)
         VALUES ($1, $2, $3, $4)
         RETURNING id, unit_number, floor, rent_amount, status`,
        [unit_number, numericFloor, numericRent, unitStatus]
      );

      return Response.json(rows[0], { status: 201 });
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (error) {
    if (error.code === '23505') {
      return Response.json(
        { error: 'A unit with that unit_number already exists' },
        { status: 409 }
      );
    }
    console.error('Units function error:', error);
    return Response.json(
      { error: error.message || 'Database error' },
      { status: 500 }
    );
  }
};
