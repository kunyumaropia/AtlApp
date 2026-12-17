import React, { useState } from 'react';
import styles from './Units.module.css';

export default function Units({ units, tenants, onAddUnit }) {
  const [showForm, setShowForm] = useState(false);
  const [number, setNumber] = useState('');
  const [type, setType] = useState('1 Bedroom');
  const [rent, setRent] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!number || !rent) return;

    setSaving(true);
    try {
      const res = await fetch('/.netlify/functions/units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unit_number: number.trim(),
          unit_type: type,
          rent_amount: Number(rent),
          status: 'vacant',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to save unit');
        return;
      }

      const resolvedType = data.unit_type || data.type || type;

      if (onAddUnit) {
        onAddUnit({
          ...data,
          unit_type: resolvedType,
          type: resolvedType,
        });
      }

      setNumber('');
      setRent('');
      setShowForm(false);
    } catch (err) {
      console.error(err);
      alert('Network error saving unit');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Apartment Units</h1>
        </div>
        <button onClick={() => setShowForm(!showForm)} className={styles.primaryButton}>
          + Add Unit
        </button>
      </div>

      {showForm && (
        <div className={styles.formCard}>
          <h2>Add Apartment Unit</h2>
          <form onSubmit={handleSubmit}>
            <label>Unit Number</label>
            <input
              type="text"
              placeholder="A101"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              required
            />

            <label>Room Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option>Single Room</option>
              <option>1 Bedroom</option>
              <option>2 Bedroom</option>
              <option>3 Bedroom</option>
            </select>

            <label>Monthly Rent</label>
            <input
              type="number"
              value={rent}
              onChange={(e) => setRent(e.target.value)}
              required
            />

            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Add Unit'}
            </button>
          </form>
        </div>
      )}

      <div className={styles.tableCard}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Unit</th>
              <th>Room Type</th>
              <th>Rent</th>
              <th>Status</th>
              <th>Tenant</th>
            </tr>
          </thead>
          <tbody>
            {units.map((unit) => {
              const tenantObj = tenants.find((t) => t.id === unit.tenant);
              return (
                <tr key={unit.id}>
                  <td>{unit.unit_number || unit.number}</td>
                  <td>{unit.unit_type || unit.type || '1 Bedroom'}</td>
                  <td>KES {Number(unit.rent_amount ?? unit.rent).toLocaleString()}</td>
                  <td>{tenantObj ? 'Occupied' : 'Vacant'}</td>
                  <td>{tenantObj ? tenantObj.name : 'None'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
