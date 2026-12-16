import { getDatabase } from '@netlify/database';

const db = getDatabase();

export default async (request) => {
  try {
    if (request.method === 'GET') {
      const rows = await db.sql`
        SELECT id, name, cost
        FROM utilities
        ORDER BY id ASC
      `;
      return Response.json(
        rows.map((row) => ({
          ...row,
          cost: Number(row.cost),
        }))
      );
    }

    if (request.method === 'POST') {
      const { name, cost } = await request.json();
      const cleanName = (name || '').trim();
      const numericCost = Number(cost);

      if (!cleanName || Number.isNaN(numericCost) || numericCost < 0) {
        return Response.json(
          { error: 'Valid utility name and non-negative cost are required' },
          { status: 400 }
        );
      }

      const [created] = await db.sql`
        INSERT INTO utilities (name, cost)
        VALUES (${cleanName}, ${numericCost})
        ON CONFLICT (name) DO UPDATE SET
          cost = EXCLUDED.cost
        RETURNING id, name, cost
      `;

      return Response.json(
        {
          ...created,
          cost: Number(created.cost),
        },
        { status: 201 }
      );
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (error) {
    console.error('Utilities function error:', error);
    return Response.json(
      { error: error.message || 'Database error' },
      { status: 500 }
    );
  }
};
