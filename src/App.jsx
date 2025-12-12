import { useEffect, useState } from "react";
import { get, ref } from "firebase/database";
import Dashboard from "./pages/dashboard.jsx";
import { db } from "./services/firebase";

function Field({
  label,
  type = "text",
  name,
  value,
  onChange,
  autoComplete,
  placeholder,
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold uppercase tracking-wider text-[#6b3a3e]">
        {label}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        className="w-full rounded-lg border border-[#ddc9b4] bg-white px-4 py-3 text-sm text-[#2c1215] transition focus:border-[#8b4f56] focus:outline-none focus:ring-2 focus:ring-[#8b4f56]/20"
      />
    </div>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginFields, setLoginFields] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Check for saved session on mount
  useEffect(() => {
    const savedAuth = localStorage.getItem("accounte_admin_auth");
    const savedExpiry = localStorage.getItem("accounte_admin_expiry");

    if (savedAuth === "true" && savedExpiry) {
      const expiryTime = parseInt(savedExpiry, 10);
      if (Date.now() < expiryTime) {
        setIsAuthenticated(true);
      } else {
        // Session expired, clear storage
        localStorage.removeItem("accounte_admin_auth");
        localStorage.removeItem("accounte_admin_expiry");
      }
    }
    setIsLoading(false);
  }, []);

  const handleLoginChange = (event) => {
    const { name, value } = event.target;
    setLoginFields((prev) => ({ ...prev, [name]: value }));
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setAuthError("");

    if (!loginFields.email.trim() || !loginFields.password) {
      setAuthError("Please fill out both fields.");
      return;
    }

    setIsLoading(true);
    console.log("🔐 Login attempt started");
    console.log("Database config:", { db });

    try {
      console.log("📍 Fetching admin credentials from Firebase...");
      const emailRef = ref(db, "admin/email");
      const passRef = ref(db, "admin/pass");

      console.log("📍 References created:", { emailRef, passRef });

      // Create timeout promise
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Firebase timeout")), 5000)
      );

      const emailPromise = get(emailRef);
      const passPromise = get(passRef);

      console.log("📍 Fetch promises created, awaiting...");

      const emailSnapshot = await Promise.race([emailPromise, timeoutPromise]);
      const passSnapshot = await Promise.race([passPromise, timeoutPromise]);

      console.log("✅ Snapshots received");
      console.log("📧 Email exists:", emailSnapshot.exists());
      console.log("🔑 Password exists:", passSnapshot.exists());

      if (!emailSnapshot.exists() || !passSnapshot.exists()) {
        console.error("❌ Admin credentials not found in database");
        setAuthError("Admin credentials are not configured.");
        return;
      }

      const storedEmail = String(emailSnapshot.val()).trim().toLowerCase();
      const storedPassword = String(passSnapshot.val());

      console.log("📧 Stored email:", storedEmail);
      console.log("🔑 Stored password length:", storedPassword.length);

      const inputEmail = loginFields.email.trim().toLowerCase();
      const inputPassword = loginFields.password;

      console.log("👤 Input email:", inputEmail);
      console.log("🔑 Input password length:", inputPassword.length);
      console.log("✔️ Email match:", inputEmail === storedEmail);
      console.log("✔️ Password match:", inputPassword === storedPassword);

      if (inputEmail === storedEmail && inputPassword === storedPassword) {
        console.log("✅ Login successful!");
        setIsAuthenticated(true);

        // Save session if Remember Me is checked
        if (rememberMe) {
          const expiryTime = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
          localStorage.setItem("accounte_admin_auth", "true");
          localStorage.setItem("accounte_admin_expiry", expiryTime.toString());
          console.log("💾 Session saved with 30-day expiry");
        } else {
          // Session only for this browser session
          const expiryTime = Date.now() + 12 * 60 * 60 * 1000; // 12 hours
          localStorage.setItem("accounte_admin_auth", "true");
          localStorage.setItem("accounte_admin_expiry", expiryTime.toString());
          console.log("💾 Session saved with 12-hour expiry");
        }
        return;
      }

      console.warn("❌ Invalid credentials provided");
      setAuthError("Invalid admin credentials.");
    } catch (error) {
      console.error("❌ Login error:", error);
      console.error("Error message:", error.message);
      console.error("Error code:", error.code);
      setAuthError(
        "Unable to connect to database. Check your Firebase config and internet connection."
      );
    } finally {
      setIsLoading(false);
      console.log("🔐 Login attempt finished");
    }
  };

  // Show loading state while checking saved session
  if (isLoading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-[#f8f4f0] via-[#f5ebe1] to-[#f0e3d5] flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-[#4a0617] to-[#6d1b2c] shadow-lg shadow-[#4a0617]/20 animate-pulse">
            <span className="text-xl font-bold tracking-wider text-white">
              AC
            </span>
          </div>
          <p className="text-sm text-[#8b6f5f]">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Dashboard />;
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-[#f8f4f0] via-[#f5ebe1] to-[#f0e3d5] px-4 py-12">
      <div className="mx-auto max-w-md">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-[#4a0617] to-[#6d1b2c] shadow-lg shadow-[#4a0617]/20">
            <span className="text-xl font-bold tracking-wider text-white">
              AC
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#4a0617]">Accounte</h1>
          <p className="text-sm text-[#8b6f5f]">Book Trading Marketplace</p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-[#e5d4c1] bg-white p-8 shadow-xl shadow-[#d8b79e]/10">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#cfa585]">
              Admin Portal
            </p>
            <h2 className="text-xl font-bold text-[#4a0617]">Secure Sign In</h2>
            <p className="mt-1 text-sm text-[#8b6f5f]">
              Use your admin credentials to manage Accounté.
            </p>
          </div>

          {authError && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {authError}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleLoginSubmit}>
            <Field
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@accounte.com"
              value={loginFields.email}
              onChange={handleLoginChange}
            />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={loginFields.password}
              onChange={handleLoginChange}
            />

            {/* Remember Me Checkbox */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#ddc9b4] text-[#4a0617] transition focus:ring-2 focus:ring-[#8b4f56]/20"
              />
              <label
                htmlFor="rememberMe"
                className="text-sm font-medium text-[#6b3a3e] cursor-pointer"
              >
                Remember me
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg bg-linear-to-r from-[#4a0617] to-[#6d1b2c] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#4a0617]/20 transition hover:shadow-xl hover:shadow-[#4a0617]/30 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-[#8b6f5f]">
          Protected by Firebase Authentication
        </p>
      </div>
    </div>
  );
}

export default App;
