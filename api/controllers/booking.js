import { supabase } from '../db/supabase.js';
import { serializeBooking, serializeBookings } from '../db/serialize.js';

// GET - Fetch all bookings
export const getAllBookings = async (req, res) => {
  try {
    const { data, error } = await supabase.from('bookings').select('*');
    if (error) throw error;
    res.status(200).json(serializeBookings(data));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET - Fetch single booking by ID
export const getBookingById = async (req, res) => {
  const { id } = req.params;
  try {
    const { data: booking, error } = await supabase
      .from('bookings').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.status(200).json(serializeBooking(booking));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST - Create a new booking
export const createBooking = async (req, res) => {
  const { userId, hotelId, roomId, checkInDate, checkOutDate, guests, totalPrice } = req.body;
  try {
    const { data: room, error: roomErr } = await supabase
      .from('rooms').select('*').eq('id', roomId).maybeSingle();
    if (roomErr) throw roomErr;
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const bookingStartDate = new Date(checkInDate);
    const bookingEndDate = new Date(checkOutDate);

    // Pick the first available room number and mark the dates unavailable.
    let chosenNumber = null;
    const updatedRoomNumbers = (room.room_numbers || []).map((rn) => {
      if (chosenNumber === null && isRoomNumberAvailable(rn, bookingStartDate, bookingEndDate)) {
        chosenNumber = rn.number;
        return { ...rn, unavailableDates: [...(rn.unavailableDates || []), checkInDate, checkOutDate] };
      }
      return rn;
    });

    if (chosenNumber === null) {
      return res.status(400).json({ message: 'No available room for the specified date range.' });
    }

    const { data: booking, error: bookErr } = await supabase
      .from('bookings')
      .insert({
        user_id: userId,
        hotel_id: hotelId,
        room_id: roomId,
        room_number: chosenNumber,
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        guests_adults: guests?.adults ?? 0,
        guests_children: guests?.children ?? 0,
        total_price: totalPrice,
      })
      .select('*, room:rooms(*)')
      .single();
    if (bookErr) throw bookErr;

    const { error: updateErr } = await supabase
      .from('rooms').update({ room_numbers: updatedRoomNumbers }).eq('id', roomId);
    if (updateErr) throw updateErr;

    res.status(201).json(serializeBooking(booking));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// PUT - Update a booking by ID
export const updateBookingById = async (req, res) => {
  const { id } = req.params;
  try {
    const updates = {};
    const map = {
      roomNumber: 'room_number',
      checkInDate: 'check_in_date',
      checkOutDate: 'check_out_date',
      totalPrice: 'total_price',
    };
    for (const [camel, snake] of Object.entries(map)) {
      if (req.body[camel] !== undefined) updates[snake] = req.body[camel];
    }
    if (req.body.guests) {
      updates.guests_adults = req.body.guests.adults ?? 0;
      updates.guests_children = req.body.guests.children ?? 0;
    }

    const { data: updatedBooking, error } = await supabase
      .from('bookings').update(updates).eq('id', id).select().maybeSingle();
    if (error) throw error;
    if (!updatedBooking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.status(200).json(serializeBooking(updatedBooking));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE - Delete a booking by ID
export const deleteBookingById = async (req, res) => {
  const { id: bookingId } = req.params;
  try {
    const { data: booking, error } = await supabase
      .from('bookings').select('*').eq('id', bookingId).maybeSingle();
    if (error) throw error;
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const { data: room, error: roomErr } = await supabase
      .from('rooms').select('*').eq('id', booking.room_id).maybeSingle();
    if (roomErr) throw roomErr;

    if (room) {
      const bookingStartDate = new Date(booking.check_in_date);
      const bookingEndDate = new Date(booking.check_out_date);
      const room_numbers = (room.room_numbers || []).map((rn) => {
        if (rn.number !== booking.room_number) return rn;
        const unavailableDates = (rn.unavailableDates || []).filter((date) => {
          const d = new Date(date);
          return !(d >= bookingStartDate && d <= bookingEndDate);
        });
        return { ...rn, unavailableDates };
      });
      const { error: updateErr } = await supabase
        .from('rooms').update({ room_numbers }).eq('id', room.id);
      if (updateErr) throw updateErr;
    }

    const { error: delErr } = await supabase.from('bookings').delete().eq('id', bookingId);
    if (delErr) throw delErr;

    res.status(200).json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET - Fetch bookings by user ID
export const getBookingsByUser = async (req, res) => {
  const { userId } = req.params;
  try {
    const { data, error } = await supabase
      .from('bookings')
      .select('*, hotel:hotels(*), room:rooms(*)')
      .eq('user_id', userId);
    if (error) throw error;
    res.status(200).json(serializeBookings(data));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Check a room number's availability for a date range (dates stored as [start,end,...]).
const isRoomNumberAvailable = (roomNumber, startDate, endDate) => {
  const dates = roomNumber.unavailableDates || [];
  for (let i = 0; i < dates.length; i += 2) {
    const unavailableStart = new Date(dates[i]);
    const unavailableEnd = new Date(dates[i + 1]);
    if (!(endDate < unavailableStart || startDate > unavailableEnd)) {
      return false;
    }
  }
  return true;
};

export const getBookingByRoomId = async (req, res, next) => {
  const { roomId } = req.params;
  try {
    const { data, error } = await supabase
      .from('bookings')
      .select('*, user:users(id,username,fname,lname,img,country,city,phone), hotel:hotels(*), room:rooms(*)')
      .eq('room_id', roomId);
    if (error) throw error;
    res.status(200).json(serializeBookings(data));
  } catch (error) {
    next(error);
  }
};
