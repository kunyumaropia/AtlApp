import { getDatabase } from '@netlify/database';

const db = getDatabase();

export default async (request) => {
  try {
    if (request.method === 'GET') {
      const rows = await db.sql`
        SELECT id, unit_number, floor, rent_amount, status
        FROM units
        ORDER BY id ASC
      `;
      return Response.json(rows);
    }

    if (request.method === 'POST') {
      const { unit_number, floor, rent_amount, status } = await request.json();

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

      const numericFloor =
        floor === undefined || floor === null || floor === ''
          ? 1
          : Number(floor);
      const numericRent = Number(rent_amount);
      const unitStatus = status || 'vacant';

      const rows = await db.sql`
        INSERT INTO units (unit_number, floor, rent_amount, status)
        VALUES (${unit_number}, ${numericFloor}, ${numericRent}, ${unitStatus})
        RETURNING id, unit_number, floor, rent_amount, status
      `;

      return Response.json(rows[0], { status: 201 });
    }

    if (request.method === 'DELETE') {
      const url = new URL(request.url);
      const idParam = url.searchParams.get('id');
      const unitNumberParam = url.searchParams.get('unit_number');

      if (!idParam && !unitNumberParam) {
        return Response.json(
          { error: 'Provide id or unit_number to delete' },
          { status: 400 }
        );
      }

      const deleted = idParam
        ? await db.sql`
            DELETE FROM units
            WHERE id = ${Number(idParam)}
            RETURNING id, unit_number
          `
        : await db.sql`
            DELETE FROM units
            WHERE unit_number = ${unitNumberParam}
            RETURNING id, unit_number
          `;

      return Response.json({ deleted });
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
