
import { useState } from "react";
import { apiRequest } from "./api";

export default function Auth({ onAuth }) {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    city: "Pune",
    diet: "no_preference",
    allergens: "",
    budget: 500,
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";

      const payload = isLogin
        ? { email: form.email, password: form.password }
        : {
            ...form,
            allergens: form.allergens
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
            budget: Number(form.budget),
          };

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      localStorage.setItem("twiggy_token", data.token);
      localStorage.setItem("twiggy_user", JSON.stringify(data.user));
      onAuth(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = {
    width: "100%",
    padding: "13px 14px",
    marginTop: "7px",
    marginBottom: "17px",
    border: "1px solid #d4e6f7",
    borderRadius: "12px",
    boxSizing: "border-box",
    fontSize: "14px",
    outline: "none",
    background: "#f8fbff",
    color: "#263b50",
    transition: "all 0.2s ease",
  };

  const labelStyle = {
    display: "block",
    color: "#385d7c",
    fontSize: "13px",
    fontWeight: "600",
    marginBottom: "2px",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(circle at 15% 20%, #d6edff 0%, transparent 35%), radial-gradient(circle at 85% 80%, #c9e6ff 0%, transparent 35%), linear-gradient(135deg, #edf7ff, #dceeff, #f5faff)",
        padding: "24px",
        boxSizing: "border-box",
        fontFamily: "'Segoe UI', sans-serif",
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: "100%",
          maxWidth: "440px",
          background: "rgba(255,255,255,0.96)",
          padding: "36px",
          borderRadius: "25px",
          boxShadow: "0 20px 60px rgba(61, 126, 180, 0.17)",
          boxSizing: "border-box",
          border: "1px solid #ffffff",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div
            style={{
              width: "75px",
              height: "75px",
              margin: "0 auto 12px",
              display: "grid",
              placeItems: "center",
              background: "linear-gradient(135deg, #dcefff, #edf7ff)",
              borderRadius: "24px",
              fontSize: "39px",
              boxShadow: "0 6px 18px rgba(80,145,200,0.13)",
            }}
          >
            🥗
          </div>

          <h1
            style={{
              color: "#3478b8",
              margin: "8px 0",
              fontSize: "31px",
              fontWeight: "800",
              letterSpacing: "-0.7px",
            }}
          >
            Twiggy Genie
          </h1>

          <p style={{ color: "#7890a5", margin: 0, fontSize: "14px" }}>
            {isLogin
              ? "Your delicious journey starts here!"
              : "Create your account and eat happy!"}
          </p>
        </div>

        {!isLogin && (
          <>
            <label style={labelStyle}>Name</label>
            <input
              style={fieldStyle}
              name="name"
              value={form.name}
              onChange={update}
              placeholder="Enter your name"
              required
            />

            <label style={labelStyle}>City</label>
            <input
              style={fieldStyle}
              name="city"
              value={form.city}
              onChange={update}
              placeholder="Enter your city"
              required
            />

            <label style={labelStyle}>Food preference</label>
            <select
              style={fieldStyle}
              name="diet"
              value={form.diet}
              onChange={update}
            >
              <option value="no_preference">No Preference</option>
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="jain">Jain</option>
            </select>

            <label style={labelStyle}>Allergens (comma separated)</label>
            <input
              style={fieldStyle}
              name="allergens"
              value={form.allergens}
              onChange={update}
              placeholder="e.g. peanuts, dairy"
            />

            <label style={labelStyle}>Default budget (₹)</label>
            <input
              style={fieldStyle}
              type="number"
              min="1"
              name="budget"
              value={form.budget}
              onChange={update}
            />
          </>
        )}

        <label style={labelStyle}>Email</label>
        <input
          style={fieldStyle}
          type="email"
          name="email"
          value={form.email}
          onChange={update}
          placeholder="Enter your email"
          required
        />

        <label style={labelStyle}>Password</label>

        <div style={{ position: "relative", marginBottom: "18px" }}>
          <input
            style={{
              ...fieldStyle,
              marginBottom: 0,
              paddingRight: "48px",
            }}
            type={showPassword ? "text" : "password"}
            name="password"
            value={form.password}
            onChange={update}
            placeholder="Enter your password"
            minLength={8}
            required
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            title={showPassword ? "Hide password" : "Show password"}
            style={{
              position: "absolute",
              right: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              fontSize: "19px",
              padding: "4px",
            }}
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>

        {error && (
          <p
            style={{
              color: "#c0394b",
              background: "#fff0f2",
              padding: "11px",
              borderRadius: "10px",
              fontSize: "13px",
              border: "1px solid #ffdce2",
            }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "15px",
            background: loading
              ? "#8bb9df"
              : "linear-gradient(110deg, #69a9df, #347fbd)",
            color: "white",
            border: 0,
            borderRadius: "13px",
            cursor: loading ? "wait" : "pointer",
            fontSize: "16px",
            fontWeight: "700",
            boxShadow: "0 7px 18px rgba(67, 139, 198, 0.25)",
            transition: "all 0.2s ease",
          }}
        >
          {loading ? "Please wait..." : isLogin ? "Login →" : "Create Account →"}
        </button>

        <p
          style={{
            textAlign: "center",
            marginTop: "24px",
            marginBottom: 0,
            color: "#7890a5",
            fontSize: "14px",
          }}
        >
          {isLogin ? "New to Twiggy? " : "Already registered? "}
          <span
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
              setShowPassword(false);
            }}
            style={{
              color: "#347fbd",
              cursor: "pointer",
              fontWeight: "700",
            }}
          >
            {isLogin ? "Create account" : "Login"}
          </span>
        </p>
      </form>
    </div>
  );
}
