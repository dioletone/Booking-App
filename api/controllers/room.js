import { randomUUID } from 'crypto';
import { supabase } from '../db/supabase.js';
import { serializeRoom, toRow } from '../db/serialize.js';

const ROOM_FIELDS = ['title', 'price', 'maxPeople', 'desc', 'capacityCheck'];

// Each room-number element needs a stable id (Mongo gave subdocs an _id automatically).
const normalizeRoomNumbers = (roomNumbers) =>
  (roomNumbers || []).map((rn) => ({
    _id: rn._id || randomUUID(),
    number: rn.number,
    unavailableDates: rn.unavailableDates || [],
    booked: rn.booked ?? false,
  }));

export const createRoom = async (req, res, next) => {
  const hotelId = req.params.hotelid;
  try {
    const row = toRow(req.body, ROOM_FIELDS);
    row.hotel_id = hotelId;
    row.room_numbers = normalizeRoomNumbers(req.body.roomNumbers);

    const { data: savedRoom, error } = await supabase
      .from('rooms').insert(row).select().single();
    if (error) throw error;
    res.status(200).json(serializeRoom(savedRoom));
  } catch (err) {
    next(err);
  }
};

export const updateRoom = async (req, res, next) => {
  try {
    const row = toRow(req.body, ROOM_FIELDS);
    if (req.body.roomNumbers) {
      row.room_numbers = normalizeRoomNumbers(req.body.roomNumbers);
    }
    const { data: updatedRoom, error } = await supabase
      .from('rooms').update(row).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.status(200).json(serializeRoom(updatedRoom));
  } catch (err) {
    next(err);
  }
};

// NOTE: unused by the current client. Kept functional with a simple scan (room
// volume is tiny) because room-number ids live inside a jsonb array.
export const updateRoomAvailability = async (req, res, next) => {
  try {
    const { data: rooms, error } = await supabase.from('rooms').select('*');
    if (error) throw error;
    const room = (rooms || []).find((r) =>
      (r.room_numbers || []).some((rn) => rn._id === req.params.id)
    );
    if (!room) {
      return res.status(404).json({ message: 'Room number not found' });
    }
    const room_numbers = room.room_numbers.map((rn) =>
      rn._id === req.params.id
        ? { ...rn, unavailableDates: [...(rn.unavailableDates || []), req.body.dates].flat() }
        : rn
    );
    const { error: updateError } = await supabase
      .from('rooms').update({ room_numbers }).eq('id', room.id);
    if (updateError) throw updateError;
    res.status(200).json('Room status has been updated.');
  } catch (err) {
    next(err);
  }
};

export const deleteRoom = async (req, res, next) => {
  try {
    const { error } = await supabase.from('rooms').delete().eq('id', req.params.id);
    if (error) throw error;
    res.status(200).json('Room has been deleted.');
  } catch (err) {
    next(err);
  }
};

export const getRoom = async (req, res, next) => {
  try {
    const { data: room, error } = await supabase
      .from('rooms').select('*').eq('id', req.params.id).maybeSingle();
    if (error) throw error;
    res.status(200).json(serializeRoom(room));
  } catch (err) {
    next(err);
  }
};

export const getAllRooms = async (req, res, next) => {
  try {
    const { data: rooms, error } = await supabase.from('rooms').select('*');
    if (error) throw error;
    res.status(200).json(serializeRoom(rooms));
  } catch (err) {
    next(err);
  }
};

export const searchRooms = async (req, res, next) => {
  const { city, startDate, endDate, adult, children, rooms: roomTotal } = req.params;

  try {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const { data: hotels, error: hotelErr } = await supabase
      .from('hotels').select('*').eq('city', city);
    if (hotelErr) throw hotelErr;

    let availableRooms = [];
    let hotelTotalAvailableRooms = [];

    for (let hotel of (hotels || [])) {
      const { data: rooms, error: roomErr } = await supabase
        .from('rooms').select('*').eq('hotel_id', hotel.id);
      if (roomErr) throw roomErr;

      let hotelAvailableRooms = [];

      for (let room of (rooms || [])) {
        const roomNumbers = room.room_numbers || [];
        const availableRoomNumbers = roomNumbers.map((roomNumber) => {
          const isAvailable = isRoomNumberAvailable(roomNumber, start, end);
          return {
            roomId: roomNumber._id,
            unavailableDates: roomNumber.unavailableDates,
            booked: !isAvailable,
            meetsCapacity: room.max_people >= parseInt(adult) + parseInt(children),
          };
        });

        const filtered = availableRoomNumbers.filter((rn) => !rn.booked && rn.meetsCapacity);

        if (filtered.length > 0) {
          hotelAvailableRooms.push({
            hotelId: hotel.id,
            roomId: room.id,
            title: room.title,
            price: room.price,
            maxPeople: room.max_people,
            desc: room.desc,
            availableRooms: filtered.length,
            roomNumbers: availableRoomNumbers.map((rn) => ({
              roomNumberId: rn.roomId,
              unavailableDates: rn.unavailableDates,
              booked: rn.booked,
            })),
          });
        }
      }

      const totalAvailableRooms = hotelAvailableRooms.reduce((acc, r) => acc + r.availableRooms, 0);
      hotelTotalAvailableRooms.push({ hotelId: hotel.id, total: totalAvailableRooms });
      availableRooms = [...availableRooms, ...hotelAvailableRooms];
    }

    availableRooms = availableRooms.filter((room) => {
      const hotelTotal = hotelTotalAvailableRooms.find((h) => h.hotelId === room.hotelId);
      return hotelTotal && hotelTotal.total >= roomTotal;
    });

    res.status(200).json(availableRooms);
  } catch (err) {
    next(err);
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

export const getRoomsByHotel = async (req, res, next) => {
  const { hotelId } = req.params;
  try {
    const { data: hotel, error: hotelErr } = await supabase
      .from('hotels').select('id').eq('id', hotelId).maybeSingle();
    if (hotelErr) throw hotelErr;
    if (!hotel) {
      return res.status(404).json({ message: 'Hotel not found' });
    }
    const { data: rooms, error } = await supabase
      .from('rooms').select('*').eq('hotel_id', hotelId);
    if (error) throw error;
    res.status(200).json(serializeRoom(rooms));
  } catch (error) {
    next(error);
  }
};
