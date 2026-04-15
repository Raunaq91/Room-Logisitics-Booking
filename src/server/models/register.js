import React, { useState } from "react";
import API from "../api";

function Register() {
  const [data, setData] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "STUDENT"
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await API.post("/users/register", data);
    alert("User Registered");
  };

  return (
    <form onSubmit={handleSubmit}>
      <input placeholder="Name"
        onChange={e => setData({...data, fullName:e.target.value})}/>
      <input placeholder="Email"
        onChange={e => setData({...data, email:e.target.value})}/>
      <input placeholder="Password"
        onChange={e => setData({...data, password:e.target.value})}/>
      <button type="submit">Register</button>
    </form>
  );
}

export default Register;