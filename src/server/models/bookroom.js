import React, { useState } from "react";
import API from "../api";

function BookRoom() {
  const [data, setData] = useState({
    user: "",
    room: "",
    slot: "",
    purpose: "",
    bookingDate: ""
  });

  const submit = async (e) => {
    e.preventDefault();
    await API.post("/bookings/create", data);
    alert("Booking Sent!");
  };

  return (
    <form onSubmit={submit}>
      <input placeholder="User ID"
        onChange={e => setData({...data, user:e.target.value})}/>
      <input placeholder="Room ID"
        onChange={e => setData({...data, room:e.target.value})}/>
      <button type="submit">Book</button>
    </form>
  );
}

export default BookRoom;