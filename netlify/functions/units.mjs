import { getDatabase } from '@netlify/database';

const db = getDatabase();

export default async (request) => {
  try {
    if (request.method === 'GET') {
      const rows = await db.sql`
        SELECT id, unit_number, unit_type, floor, rent_amount, status
        FROM units
        ORDER BY id ASC
      `;
      return Response.json(rows);
    }

    if (request.method === 'POST') {
      const { unit_number, unit_type, floor, rent_amount, status } = await request.json();

      if (
        !unit_number ||
        rent_amount === undefined ||
        rent_amount === null ||
        rent_amount === ''
      ) {
        return Response.json(
          { error: 'unit_number and rent_amount are required' },
          { status: 400 }
        );
      }

      const typeValue = unit_type || '1 Bedroom';
      const numericFloor =
        floor === undefined || floor === null || floor === ''
          ? 1
          : Number(floor);
      const numericRent = Number(rent_amount);
      const unitStatus = status || 'vacant';

      const rows = await db.sql`
        INSERT INTO units (unit_number, unit_type, floor, rent_amount, status)
        VALUES (${unit_number}, ${typeValue}, ${numericFloor}, ${numericRent}, ${unitStatus})
        RETURNING id, unit_number, unit_type, floor, rent_amount, status
      `;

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

