
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link
} from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import HomePage  from "./pages/HomePage";   

function LoginSuccess() {
  return (
    <main className="success-page">
      <div className="success-card">
        <CheckCircle2 size={55} />
        <h1>Login successful!</h1>
        <p>Your authentication was completed successfully.</p>
        <Link to="/login">Return to login</Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login-success" element={<LoginSuccess />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
