
import { useState } from "react";
import { apiRequest } from "./api";

export default function Auth({ onAuth }) {
  const [isLogin, setIsLogin] = useState(true);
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
    padding: "12px",
    marginTop: "6px",
    marginBottom: "14px",
    border: "1px solid #ddd",
    borderRadius: "9px",
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#f8faf9",
      padding: "20px"
    }}>
      <form onSubmit={submit} style={{
        width: "100%",
        maxWidth: "420px",
        background: "white",
        padding: "30px",
        borderRadius: "18px",
        boxShadow: "0 8px 35px #00000012"
      }}>
        <h1 style={{ color: "#26966f" }}>Twiggy Genie</h1>
        <p>{isLogin ? "Welcome back! Login to continue." : "Create your Twiggy account."}</p>

        {!isLogin && <>
          <label>Name</label>
          <input style={fieldStyle} name="name" value={form.name} onChange={update} required />

          <label>City</label>
          <input style={fieldStyle} name="city" value={form.city} onChange={update} required />

          <label>Food preference</label>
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
          <label>Allergens (comma separated)</label>
          <input style={fieldStyle} name="allergens" value={form.allergens} onChange={update} placeholder="e.g. peanuts, dairy" />

          <label>Default budget (₹)</label>
          <input style={fieldStyle} type="number" min="1" name="budget" value={form.budget} onChange={update} />
        </>}

        <label>Email</label>
        <input style={fieldStyle} type="email" name="email" value={form.email} onChange={update} required />

        <label>Password</label>
        <input style={fieldStyle} type="password" name="password" value={form.password} onChange={update} minLength={8} required />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button type="submit" disabled={loading} style={{
          width: "100%",
          padding: "13px",
          background: "#26966f",
          color: "white",
          border: 0,
          borderRadius: "9px",
          cursor: "pointer"
        }}>
          {loading ? "Please wait..." : isLogin ? "Login" : "Create Account"}
        </button>

        <p style={{ textAlign: "center", marginTop: "18px" }}>
          {isLogin ? "New to Twiggy? " : "Already registered? "}
          <span
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
            style={{ color: "#26966f", cursor: "pointer", fontWeight: "bold" }}
          >
            {isLogin ? "Create account" : "Login"}
          </span>
        </p>
      </form>
    </div>
  );
}
