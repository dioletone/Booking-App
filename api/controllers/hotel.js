import { supabase } from '../db/supabase.js';
import { serializeHotel, toRow } from '../db/serialize.js';

const HOTEL_FIELDS = [
  'name', 'type', 'city', 'address', 'distance', 'photos', 'title', 'desc',
  'rating', 'facilities', 'reviewsCount', 'cheapestPrice', 'featured',
];

export const createHotel = async (req, res, next) => {
  try {
    const row = toRow(req.body, HOTEL_FIELDS);
    const { data: savedHotel, error } = await supabase
      .from('hotels').insert(row).select().single();
    if (error) throw error;
    res.status(200).json(serializeHotel(savedHotel));
  } catch (error) {
    next(error);
  }
};

export const updateHotel = async (req, res, next) => {
  try {
    const row = toRow(req.body, HOTEL_FIELDS);
    const { data: updatedHotel, error } = await supabase
      .from('hotels').update(row).eq('id', req.params.id).select().maybeSingle();
    if (error) throw error;
    if (!updatedHotel) {
      return res.status(404).json({ message: 'Hotel not found' });
    }
    res.status(200).json(serializeHotel(updatedHotel));
  } catch (error) {
    next(error);
  }
};

export const deleteHotel = async (req, res, next) => {
  try {
    const { data: deleted, error } = await supabase
      .from('hotels').delete().eq('id', req.params.id).select().maybeSingle();
    if (error) throw error;
    if (!deleted) {
      return res.status(404).json({ message: 'Hotel not found' });
    }
    res.status(200).json({ message: 'Hotel deleted successfully', deletedHotel: serializeHotel(deleted) });
  } catch (error) {
    next(error);
  }
};

export const getHotel = async (req, res, next) => {
  try {
    const { data: hotel, error } = await supabase
      .from('hotels').select('*').eq('id', req.params.id).maybeSingle();
    if (error) throw error;
    if (!hotel) {
      return res.status(404).json({ message: 'Hotel not found' });
    }
    res.status(200).json(serializeHotel(hotel));
  } catch (error) {
    next(error);
  }
};

export const getAllHotels = async (req, res, next) => {
  try {
    const { data: hotels, error } = await supabase.from('hotels').select('*');
    if (error) throw error;
    res.status(200).json(serializeHotel(hotels));
  } catch (error) {
    next(error);
  }
};

export const searchHotels = async (req, res, next) => {
  try {
    const { type, facilities, distance } = req.query;

    let query = supabase.from('hotels').select('*');
    if (type) {
      query = query.eq('type', type.toString());
    }
    if (facilities && facilities.length > 0) {
      // Mongo $in on an array field == Postgres array overlap.
      query = query.overlaps('facilities', facilities.map((f) => f.toString()));
    }
    if (distance) {
      query = query.lte('distance', parseInt(distance));
    }

    const { data: hotels, error } = await query;
    if (error) throw error;
    res.status(200).json(serializeHotel(hotels));
  } catch (error) {
    next(error);
  }
};
