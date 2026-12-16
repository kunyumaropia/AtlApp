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

async function sql(strings, ...values) {
  const text = strings.reduce(
    (acc, part, idx) => acc + part + (idx < values.length ? `$${idx + 1}` : ''),
    ''
  );
  const result = await getPool().query(text, values);
  return result.rows;
}

export default async (request) => {
  try {
    getPool();

    if (request.method === 'GET') {
      const rows = await sql`
        SELECT id, full_name, email, phone, unit_number, created_at
        FROM tenants
        ORDER BY id DESC
      `;
      return Response.json(rows);
    }

    if (request.method === 'POST') {
      const { full_name, email, phone, unit_number } = await request.json();

      if (!full_name || !email) {
        return Response.json(
          { error: 'full_name and email are required' },
          { status: 400 }
        );
      }

      const [created] = await sql`
        INSERT INTO tenants (full_name, email, phone, unit_number)
        VALUES (${full_name}, ${email}, ${phone || null}, ${unit_number || null})
        RETURNING id, full_name, email, phone, unit_number, created_at
      `;

      return Response.json(created, { status: 201 });
    }

    if (request.method === 'PATCH') {
      const { id, unit_number } = await request.json();
      const numericId = Number(id);

      if (!numericId) {
        return Response.json({ error: 'Valid tenant id is required' }, { status: 400 });
      }

      const [updated] = await sql`
        UPDATE tenants
        SET unit_number = ${unit_number || null}
        WHERE id = ${numericId}
        RETURNING id, full_name, email, phone, unit_number, created_at
      `;

      if (!updated) {
        return Response.json({ error: 'Tenant not found' }, { status: 404 });
      }

      return Response.json(updated);
    }

    if (request.method === 'DELETE') {
      const url = new URL(request.url);
      let id = url.searchParams.get('id');

      if (!id) {
        try {
          const body = await request.json();
          id = body.id;
        } catch (_) {}
      }

      const numericId = Number(id);
      if (!numericId) {
        return Response.json({ error: 'Valid tenant id is required' }, { status: 400 });
      }

      const [deleted] = await sql`
        DELETE FROM tenants
        WHERE id = ${numericId}
        RETURNING id
      `;

      if (!deleted) {
        return Response.json({ error: 'Tenant not found' }, { status: 404 });
      }

      return Response.json({ deletedId: deleted.id });
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (error) {
    if (error.code === '23505') {
      return Response.json(
        { error: 'A tenant with that email already exists' },
        { status: 409 }
      );
    }
    console.error('Tenants function error:', error);
    return Response.json(
      { error: error.message || 'Database error' },
      { status: 500 }
    );
  }
};

