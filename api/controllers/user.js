import bcrypt from 'bcryptjs';
import { supabase } from '../db/supabase.js';
import { serializeUser, toRow } from '../db/serialize.js';

const USER_FIELDS = [
  'username', 'email', 'fname', 'lname', 'country', 'city', 'phone', 'img', 'status', 'isAdmin',
];

export const updateUser = async (req, res, next) => {
  try {
    const { password, ...otherFields } = req.body;
    const row = toRow(otherFields, USER_FIELDS);

    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);
      row.password = hash;
    }

    const { data: updatedUser, error } = await supabase
      .from('users').update(row).eq('id', req.params.id).select().single();
    if (error) throw error;

    res.status(200).json(serializeUser(updatedUser));
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { error } = await supabase.from('users').delete().eq('id', req.params.id);
    if (error) throw error;
    res.status(200).json('User has been deleted.');
  } catch (err) {
    next(err);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const { data: user, error } = await supabase
      .from('users').select('*').eq('id', req.params.id).maybeSingle();
    if (error) throw error;
    res.status(200).json(serializeUser(user));
  } catch (err) {
    next(err);
  }
};

export const getUserByName = async (req, res, next) => {
  try {
    const { data: user, error } = await supabase
      .from('users').select('*').eq('username', req.params.username).maybeSingle();
    if (error) throw error;
    res.status(200).json(serializeUser(user));
  } catch (err) {
    next(err);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const { data: users, error } = await supabase.from('users').select('*');
    if (error) throw error;
    res.status(200).json((users || []).map(serializeUser));
  } catch (err) {
    next(err);
  }
};
