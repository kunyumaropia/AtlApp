import React, { useEffect, useState } from 'react';
import './App.css';

import TopHeader from './Components/TopHeader';
import Sidebar from './Components/Sidebar';
import Dashboard from './Components/Dashboard';
import Owner from './Components/Owner';
import Units from './Components/Units';
import Tenants from './Components/Tenants';
import Utilities from './Components/Utilities';
import Bills from './Components/Bills';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [owner, setOwner] = useState({
    name: '',
    email: '',
    phone: '',
    apartment_name: 'ATL Heights',
    location: 'Nairobi, Kenya',
  });

  const [units, setUnits] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [utilities, setUtilities] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [unitsRes, tenantsRes, ownerRes, utilitiesRes] = await Promise.all([
          fetch('/.netlify/functions/units'),
          fetch('/.netlify/functions/tenants'),
          fetch('/.netlify/functions/owner'),
          fetch('/.netlify/functions/utilities'),
        ]);

        const dbUnits = unitsRes.ok ? await unitsRes.json() : [];
        const dbTenants = tenantsRes.ok ? await tenantsRes.json() : [];
        const dbOwner = ownerRes.ok ? await ownerRes.json() : null;
        const dbUtilities = utilitiesRes.ok ? await utilitiesRes.json() : [];

        if (!active) return;

        if (dbOwner) {
          setOwner({
            name: dbOwner.name || '',
            email: dbOwner.email || '',
            phone: dbOwner.phone || '',
            apartment_name: dbOwner.apartment_name || 'ATL Heights',
            location: dbOwner.location || 'Nairobi, Kenya',
          });
        }

        const formattedUnits = dbUnits.map((u) => {
          const assignedTenant = dbTenants.find((t) => t.unit_number === u.unit_number);
          return {
            id: u.id,
            number: u.unit_number,
            unit_number: u.unit_number,
            floor: u.floor,
            unit_type: u.unit_type || u.type || '1 Bedroom',
            type: u.unit_type || u.type || '1 Bedroom',
            rent: Number(u.rent_amount),
            rent_amount: Number(u.rent_amount),
            status: assignedTenant ? 'occupied' : (u.status || 'vacant'),
            tenant: assignedTenant ? assignedTenant.id : null,
          };
        });

        const formattedTenants = dbTenants.map((t) => {
          const matchedUnit = formattedUnits.find((u) => u.unit_number === t.unit_number);
          return {
            id: t.id,
            name: t.full_name,
            full_name: t.full_name,
            email: t.email,
            phone: t.phone,
            unit_number: t.unit_number,
            unit: matchedUnit ? matchedUnit.id : null,
          };
        });

        const formattedUtilities = dbUtilities.map((util) => ({
          id: util.id,
          name: util.name,
          cost: Number(util.cost),
        }));

        setUnits(formattedUnits);
        setTenants(formattedTenants);
        setUtilities(formattedUtilities);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const toggleSidebar = () => setSidebarCollapsed(!sidebarCollapsed);

  const handleNavigate = (page) => {
    setActivePage(page);
    if (window.innerWidth <= 600) setSidebarCollapsed(true);
  };

  const totalUnits = units.length;
  const activeTenants = tenants.length;
  const rentIncome = units.reduce((acc, u) => (u.tenant !== null ? acc + u.rent : acc), 0);
  const utilityIncomePerTenant = utilities.reduce((acc, util) => acc + util.cost, 0);
  const utilityIncome = utilityIncomePerTenant * activeTenants;
  const totalIncome = rentIncome + utilityIncome;

  const handleSaveOwner = async (newOwner) => {
    try {
      const response = await fetch('/.netlify/functions/owner', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOwner),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save owner');
      }
      setOwner(data);
      alert("Owner information saved successfully!");
    } catch (err) {
      console.error('Save owner error:', err);
      alert(`Error saving owner: ${err.message}`);
    }
  };

  const handleAddUnit = (savedUnit) => {
    const formatted = {
      id: savedUnit.id,
      number: savedUnit.unit_number,
      unit_number: savedUnit.unit_number,
      floor: savedUnit.floor,
      unit_type: savedUnit.unit_type || savedUnit.type || '1 Bedroom',
      type: savedUnit.unit_type || savedUnit.type || '1 Bedroom',
      rent: Number(savedUnit.rent_amount),
      rent_amount: Number(savedUnit.rent_amount),
      status: savedUnit.status || 'vacant',
      tenant: null,
    };
    setUnits((prev) => [...prev, formatted]);
    alert("Unit added successfully!");
  };

  const handleAddTenant = (newTenantData) => {
    const tenantId =
      newTenantData.id ??
      (tenants.length ? Math.max(...tenants.map(t => t.id)) + 1 : 1);
    const tenant = { ...newTenantData, id: tenantId };

    setTenants((prev) => [...prev, tenant]);
    setUnits((prev) =>
      prev.map((u) => (u.id === tenant.unit ? { ...u, tenant: tenantId, status: 'occupied' } : u))
    );
    alert("Tenant allocated successfully!");
  };

  const handleAddUtility = async (newUtilData) => {
    try {
      const response = await fetch('/.netlify/functions/utilities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUtilData),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save utility');
      }

      const formatted = {
        id: data.id,
        name: data.name,
        cost: Number(data.cost),
      };

      setUtilities((prev) => {
        const exists = prev.some((u) => u.id === formatted.id || u.name === formatted.name);
        if (exists) {
          return prev.map((u) =>
            u.id === formatted.id || u.name === formatted.name ? formatted : u
          );
        }
        return [...prev, formatted];
      });

      alert("Utility added successfully!");
    } catch (err) {
      console.error('Add utility error:', err);
      alert(`Error saving utility: ${err.message}`);
    }
  };

  return (
    <div className="appContainer">
      <TopHeader onToggleSidebar={toggleSidebar} />
      <Sidebar 
        sidebarCollapsed={sidebarCollapsed} 
        onToggleSidebar={toggleSidebar} 
        activePage={activePage} 
        onNavigate={handleNavigate} 
      />

      <main className={`mainContent ${sidebarCollapsed ? 'expanded' : ''}`}>
        {activePage === 'dashboard' && (
          <Dashboard 
            totalIncome={totalIncome}
            totalUnits={totalUnits}
            utilityIncome={utilityIncome}
            activeTenants={activeTenants}
            units={units}
            utilities={utilities}
            tenants={tenants}
          />
        )}
        {activePage === 'owner' && <Owner owner={owner} onSaveOwner={handleSaveOwner} />}
        {activePage === 'units' && <Units units={units} tenants={tenants} onAddUnit={handleAddUnit} />}
        {activePage === 'tenants' && <Tenants tenants={tenants} units={units} onAddTenant={handleAddTenant} />}
        {activePage === 'utilities' && <Utilities utilities={utilities} onAddUtility={handleAddUtility} />}
        {activePage === 'bills' && <Bills tenants={tenants} units={units} utilities={utilities} />}
      </main>
    </div>
  );
}

