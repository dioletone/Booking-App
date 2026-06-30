import React from "react";
import axios from "axios";
import { useBookings } from "../../context/BookingContext";
import '../../styles/BookingProfile.css';

const BookingProfile = () => {
  const {
    bookings,
    bookingLoading: loading,
    refetchBookings,
  } = useBookings();

  const handleDelete = async (bookingId) => {
    try {
      await axios.delete(`/bookings/${bookingId}`);
      console.log("Delete Successful");
      refetchBookings(); // Re-fetch the bookings after a successful deletion
    } catch (err) {
      console.error("Error deleting booking:", err);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="bookings-container">
      <h2>Booking List:</h2>
      {bookings && bookings.length > 0 ? (
        bookings.map((booking) => (
          <div key={booking._id} className="booking-item">
            <div>
              <h4>{booking.hotel.name}</h4>
              <p>Check-in: {new Date(booking.checkInDate).toLocaleDateString()}</p>
              <p>Check-out: {new Date(booking.checkOutDate).toLocaleDateString()}</p>
              <p>Guests: {booking.guests.adults} adults, {booking.guests.children} children</p>
              <p>Total Price: ${booking.totalPrice}</p>
            </div>
            <button className="delete-btn" onClick={() => handleDelete(booking._id)}>X</button>
          </div>
        ))
      ) : (
        <div className="booking-item"><h4>No bookings found.</h4></div>
      )}
    </div>
  );
};

export default BookingProfile;