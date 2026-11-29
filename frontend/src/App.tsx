import { Route, Routes, Link } from "react-router-dom";
import Layout from "./components/Layout";
import ScrollToHash from "./components/ScrollToHash";
import Protected from "./components/Protected";
import Home from "./pages/Home";
import { Login, Register } from "./pages/AuthPages";
import Search from "./pages/Search";
import Provider from "./pages/Provider";
import Book from "./pages/Book";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Messages from "./pages/Messages";
import Notifications from "./pages/Notifications";
import Admin from "./pages/Admin";
import Saved from "./pages/Saved";
import { ForgotPassword, ResetPassword } from "./pages/PasswordPages";

export default function App() {
  return (
    <>
    <ScrollToHash />
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/search" element={<Search />} />
        <Route path="/saved" element={<Protected roles={["PATIENT"]}><Saved /></Protected>} />
        <Route path="/providers/:id" element={<Provider />} />
        <Route path="/book/:id" element={<Protected roles={["PATIENT"]}><Book /></Protected>} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/profile" element={<Protected roles={["PATIENT", "NURSE", "DOCTOR"]}><Profile /></Protected>} />
        <Route path="/messages" element={<Protected roles={["PATIENT", "NURSE", "DOCTOR"]}><Messages /></Protected>} />
        <Route path="/messages/:userId" element={<Protected roles={["PATIENT", "NURSE", "DOCTOR"]}><Messages /></Protected>} />
        <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
        <Route path="/admin" element={<Protected roles={["ADMIN"]}><Admin /></Protected>} />
        <Route path="*" element={<div className="p-16 text-center"><h1 className="text-3xl font-bold">Page not found</h1><Link to="/" className="btn-primary mt-6">Back to home</Link></div>} />
      </Route>
    </Routes>
    </>
  );
}
