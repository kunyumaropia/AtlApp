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
    name: "Njoroge Kamau",
    email: "Kamau@example.com",
    phone: "0712345678"
  });

  const [units, setUnits] = useState([]);
  const [tenants, setTenants] = useState([]);

  const [utilities, setUtilities] = useState([
    { id: 1, name: "Water", cost: 1000 }
  ]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [unitsRes, tenantsRes] = await Promise.all([
          fetch('/.netlify/functions/units'),
          fetch('/.netlify/functions/tenants'),
        ]);

        const dbUnits = unitsRes.ok ? await unitsRes.json() : [];
        const dbTenants = tenantsRes.ok ? await tenantsRes.json() : [];

        if (!active) return;

        const formattedUnits = dbUnits.map((u) => {
          const assignedTenant = dbTenants.find((t) => t.unit_number === u.unit_number);
          return {
            id: u.id,
            number: u.unit_number,
            unit_number: u.unit_number,
            floor: u.floor,
            type: `Floor ${u.floor ?? 1}`,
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

        setUnits(formattedUnits);
        setTenants(formattedTenants);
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

  const handleSaveOwner = (newOwner) => {
    setOwner(newOwner);
    alert("Owner information saved successfully!");
  };

  const handleAddUnit = (savedUnit) => {
    const formatted = {
      id: savedUnit.id,
      number: savedUnit.unit_number,
      unit_number: savedUnit.unit_number,
      floor: savedUnit.floor,
      type: savedUnit.type || `Floor ${savedUnit.floor ?? 1}`,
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

  const handleAddUtility = (newUtilData) => {
    const util = {
      id: utilities.length ? Math.max(...utilities.map(u => u.id)) + 1 : 1,
      ...newUtilData
    };
    setUtilities([...utilities, util]);
    alert("Utility added successfully!");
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
