// src/components/AdminPage.jsx

import React, { useState } from "react";
import AdminSidebar from "./admin/AdminSidebar";
import AdminContent from "./admin/AdminContent";
import "./AdminPage.css";

const AdminPage = ({ onLoadScene }) => {
  const [activeSection, setActiveSection] = useState("scenes");

  return (
    <div className="admin-page">
      <AdminSidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      <AdminContent activeSection={activeSection} onLoadScene={onLoadScene} />
    </div>
  );
};

export default AdminPage;
