// Password box with an eye button to show or hide the password
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ label, name, value, onChange }) {
  const [show, setShow] = useState(false);

  return (
    <label className="field">
      <span>{label}</span>
      <div className="password-box">
        <input
          name={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          required
          minLength={6}
        />
        <button type="button" className="eye-btn" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </label>
  );
}