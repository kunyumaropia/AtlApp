import React, { useState } from 'react';
import styles from './Tenants.module.css';

export default function Tenants({ tenants, units, onAddTenant }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [unitId, setUnitId] = useState('');
  const [saving, setSaving] = useState(false);

  const vacantUnits = units.filter((u) => u.tenant === null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!unitId) {
      alert('Please select a vacant unit.');
      return;
    }

    const selectedUnit = units.find((u) => u.id === Number(unitId));
    setSaving(true);

    try {
      const res = await fetch('/.netlify/functions/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: name,
          email,
          phone,
          unit_number: selectedUnit ? selectedUnit.number : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to save tenant');
        return;
      }

      if (onAddTenant) {
        onAddTenant({
          id: data.id,
          name: data.full_name,
          email: data.email,
          phone: data.phone,
          unit: Number(unitId),
        });
      }

      setName('');
      setEmail('');
      setPhone('');
      setUnitId('');
    } catch (err) {
      console.error(err);
      alert('Network error saving tenant');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Tenant Allocation</h1>
          <p>Allocate tenants to apartment units</p>
        </div>
      </div>

      <div className={styles.formCard}>
        <h2>Allocate Tenant</h2>
        <form onSubmit={handleSubmit}>
          <label>Tenant Name</label>
          <input
            type="text"
            placeholder="Lucas Maropia"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Email</label>
          <input
            type="email"
            placeholder="lucas@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Phone</label>
          <input
            type="text"
            placeholder="0712345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <label>Select Unit</label>
          <select value={unitId} onChange={(e) => setUnitId(e.target.value)} required>
            <option value="">Select vacant unit</option>
            {vacantUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {u.number} - {u.type} (KES {u.rent.toLocaleString()})
              </option>
            ))}
          </select>

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Allocate Unit'}
          </button>
        </form>
      </div>

      <div className={styles.tableCard}>
        <h2>Current Tenants</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Unit</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((tenant) => {
              const unitObj = units.find((u) => u.id === tenant.unit || u.number === tenant.unit_number);
              return (
                <tr key={tenant.id}>
                  <td>{tenant.name || tenant.full_name}</td>
                  <td>{tenant.email || '-'}</td>
                  <td>{tenant.phone}</td>
                  <td>{unitObj ? unitObj.number : tenant.unit_number || 'Not assigned'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
