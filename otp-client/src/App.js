import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate } from "react-router-dom";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";

// OTP Login Component
function OtpLogin() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("form"); // form → otp
  const [message, setMessage] = useState("");
  const [alertType, setAlertType] = useState("");  // success | danger
  const [timeLeft, setTimeLeft] = useState(0);
  const navigate = useNavigate();

  // ⏳ countdown effect

 useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const sendOtp = async () => {
    if (!name || !email || !password || !phone) {
      setMessage("⚠️ Please fill all fields before requesting OTP");
      setAlertType("danger");
      return;
    }

    try {
      const res = await axios.post("http://localhost:5000/send-otp", { phone });
      setMessage(res.data.message);
      setAlertType("success");
      setStep("otp");
      setTimeLeft(180); // 3 minutes = 180 seconds
    } catch (error) {
      setMessage(error.response?.data?.error || "Error sending OTP");
      setAlertType("danger");
    }
  };

  const verifyOtp = async () => {
    if (timeLeft <= 0) {
      setMessage("❌ OTP expired. Please request a new one.");
      setAlertType("danger");
      return;
    }

    try {
      const res = await axios.post("http://localhost:5000/verify-otp", { phone, otp });
      setMessage(res.data.message);

      if (res.data.success) {
        setAlertType("success");
        navigate("/dashboard", { state: { name, email, phone } });
      } else {
        setAlertType("danger");
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Error verifying OTP");
      setAlertType("danger");
    }
  };

  // ⏳ Format mm:ss
  const formatTime = (seconds) => {
    const m = String(Math.floor(seconds / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="d-flex align-items-center justify-content-center vh-100 bg-gradient">
      <div
        className="card shadow-lg p-4 border-0"
        style={{ width: "450px", borderRadius: "20px", background: "#ffffffee" }}
      >
        <h2 className="text-center mb-4 fw-bold text-primary">🔐 Secure OTP Login</h2>

        {step === "form" && (
          <>
            <div className="mb-3">
              <label className="form-label fw-semibold">Full Name</label>
              <input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="form-control rounded-pill"
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-control rounded-pill"
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Password</label>
              <input
                type="password"
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-control rounded-pill"
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Phone Number</label>
              <input
                type="text"
                placeholder="91XXXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="form-control rounded-pill"
              />
            </div>
            <button onClick={sendOtp} className="btn btn-primary w-100 rounded-pill fw-bold">
              Send OTP 📩
            </button>
          </>
        )}

        {step === "otp" && (
          <>
            <div className="mb-3">
              <label className="form-label fw-semibold">Enter OTP</label>
              <input
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="form-control rounded-pill"
              />
            </div>
            <button
              onClick={verifyOtp}
              className="btn btn-success w-100 rounded-pill fw-bold"
              disabled={timeLeft <= 0}
            >
              ✅ Verify OTP
            </button>

            <p className="text-center mt-3">
              {timeLeft > 0 ? (
                <span>
                  ⏳ OTP expires in: <strong>{formatTime(timeLeft)}</strong>
                </span>
              ) : (
                <span className="text-danger">❌ OTP expired</span>
              )}
            </p>
          </>
        )}

        {/* ✅ Bootstrap Alert */}
        {message && (
          <div className={`alert alert-${alertType} mt-3`} role="alert">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}

// Dashboard Component (after login)
function Dashboard({ location }) {
  return (
    <div className="text-center mt-5">
      <h1 className="fw-bold text-success">🎉 Welcome to your Dashboard!</h1>
      <p>You have successfully logged in via OTP.</p>
    </div>
  );
}

// Main App with Router
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<OtpLogin />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
