import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import WelcomePage        from "./components/WelcomePage";
import StudentRegister    from "./components/StudentRegister";
import StudentLogin       from "./components/StudentLogin";
import StudentDashboard   from "./components/StudentDashboard";
import AdminLogin         from "./components/AdminLogin";
import AdminDashboard     from "./components/AdminDashboard";
import CompanyRegister    from "./components/CompanyRegister";
import CompanyLogin    from "./components/CompanyLogin";
import CompanyDashboard from "./components/CompanyDashboard";

function App() {
  return (
    <Router>
      <Routes>
        {/* ===== General ===== */}
        <Route path="/"                    element={<WelcomePage />}      />

        {/* ===== Student ===== */}
        <Route path="/register"            element={<StudentRegister />}  />
        <Route path="/login"               element={<StudentLogin />}     />
        <Route path="/student/dashboard"   element={<StudentDashboard />} />

        {/* ===== Admin ===== */}
        <Route path="/admin/login"         element={<AdminLogin />}       />
        <Route path="/admin/dashboard"     element={<AdminDashboard />}   />

        {/* ===== Company ===== */}
        <Route path="/company/register"    element={<CompanyRegister />}  />
         <Route path="/company/login"       element={<CompanyLogin />}     /> 
        <Route path="/company/dashboard"   element={<CompanyDashboard />} /> 
      </Routes>
    </Router>
  );
}

export default App;