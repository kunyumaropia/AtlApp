import { getDatabase } from '@netlify/database';

const db = getDatabase();

export default async (request) => {
  try {
    if (request.method === 'GET') {
      const [row] = await db.sql`
        SELECT id, name, email, phone, apartment_name, location
        FROM owner_profile
        WHERE id = 1
      `;
      return Response.json(
        row || {
          id: 1,
          name: '',
          email: '',
          phone: '',
          apartment_name: 'ATL Heights',
          location: 'Nairobi, Kenya',
        }
      );
    }

    if (request.method === 'PUT' || request.method === 'POST') {
      const { name, email, phone, apartment_name, location } = await request.json();

      if (!name || !email) {
        return Response.json(
          { error: 'name and email are required' },
          { status: 400 }
        );
      }

      const [updated] = await db.sql`
        INSERT INTO owner_profile (id, name, email, phone, apartment_name, location, updated_at)
        VALUES (
          1,
          ${name.trim()},
          ${email.trim()},
          ${(phone || '').trim()},
          ${(apartment_name || 'ATL Heights').trim()},
          ${(location || 'Nairobi, Kenya').trim()},
          NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          apartment_name = EXCLUDED.apartment_name,
          location = EXCLUDED.location,
          updated_at = NOW()
        RETURNING id, name, email, phone, apartment_name, location
      `;

      return Response.json(updated);
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (error) {
    console.error('Owner function error:', error);
    return Response.json(
      { error: error.message || 'Database error' },
      { status: 500 }
    );
  }
};
