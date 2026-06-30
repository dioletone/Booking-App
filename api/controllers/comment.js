import { supabase } from '../db/supabase.js';
import { serializeComment } from '../db/serialize.js';

const USER_SELECT = 'user:users(username,img)';

// Build the nested reply tree the client expects from a flat comment list
// (Mongo kept an explicit replies[] array; here we derive it from parent_comment_id).
const buildTree = (rows) => {
  const nodes = (rows || []).map((c) => ({ ...c, replies: [] }));
  const byId = {};
  nodes.forEach((n) => { byId[n.id] = n; });
  const roots = [];
  nodes.forEach((n) => {
    if (n.parent_comment_id && byId[n.parent_comment_id]) {
      byId[n.parent_comment_id].replies.push(n);
    } else {
      roots.push(n);
    }
  });
  return roots;
};

export const getCommentsByHotel = async (req, res) => {
  const { hotelId } = req.params;
  try {
    const { data, error } = await supabase
      .from('comments').select(`*, ${USER_SELECT}`)
      .eq('hotel_id', hotelId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    const roots = buildTree(data);
    res.status(200).json(roots.map(serializeComment));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateHotelRating = async (hotelId) => {
  const { data: comments, error } = await supabase
    .from('comments').select('rating').eq('hotel_id', hotelId);
  if (error) throw error;

  if (comments && comments.length > 0) {
    const sumRatings = comments.reduce((sum, c) => sum + (c.rating || 0), 0);
    const avgRating = sumRatings / comments.length;
    await supabase.from('hotels')
      .update({ rating: avgRating, reviews_count: comments.length }).eq('id', hotelId);
  } else {
    await supabase.from('hotels').update({ rating: 0, reviews_count: 0 }).eq('id', hotelId);
  }
};

export const createComment = async (req, res) => {
  const { hotel, user, text, rating } = req.body;
  try {
    const { data: saved, error } = await supabase
      .from('comments')
      .insert({ user_id: user, hotel_id: hotel, text, rating })
      .select(`*, ${USER_SELECT}`)
      .single();
    if (error) throw error;

    await updateHotelRating(hotel);
    res.status(201).json(serializeComment(saved));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const replyComment = async (req, res) => {
  const { hotel, user, text, parentComment } = req.body;
  try {
    const { data: parent, error: parentErr } = await supabase
      .from('comments').select('id').eq('id', parentComment).maybeSingle();
    if (parentErr) throw parentErr;
    if (!parent) {
      return res.status(404).json({ error: 'Parent comment not found' });
    }

    const { data: saved, error } = await supabase
      .from('comments')
      .insert({ user_id: user, hotel_id: hotel, text, parent_comment_id: parentComment })
      .select(`*, ${USER_SELECT}`)
      .single();
    if (error) throw error;

    res.status(201).json(serializeComment(saved));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateComment = async (req, res) => {
  const { commentId } = req.params;
  const { text } = req.body;
  try {
    const { data: updated, error } = await supabase
      .from('comments').update({ text }).eq('id', commentId).select().maybeSingle();
    if (error) throw error;
    if (!updated) return res.status(404).json({ error: 'Comment not found' });
    res.status(200).json(serializeComment(updated));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteComment = async (req, res) => {
  const { commentId } = req.params;
  try {
    const { data: deleted, error } = await supabase
      .from('comments').delete().eq('id', commentId).select().maybeSingle();
    if (error) throw error;
    if (!deleted) return res.status(404).json({ error: 'Comment not found' });
    res.status(200).json({ message: 'Comment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const likesComment = async (req, res) => {
  try {
    const { data: comment, error } = await supabase
      .from('comments').select('*').eq('id', req.params.id).maybeSingle();
    if (error) throw error;
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const userId = req.body.userId;
    let likedBy = comment.liked_by || [];
    let likes = comment.likes || 0;

    if (likedBy.includes(userId)) {
      likes -= 1;
      likedBy = likedBy.filter((id) => id !== userId);
    } else {
      likes += 1;
      likedBy = [...likedBy, userId];
    }

    const { data: updated, error: updateErr } = await supabase
      .from('comments').update({ likes, liked_by: likedBy }).eq('id', req.params.id).select().single();
    if (updateErr) throw updateErr;

    res.status(200).json(serializeComment(updated));
  } catch (err) {
    res.status(500).json(err);
  }
};

export const getCommentsbyUser = async (req, res, next) => {
  const { userId } = req.params;
  try {
    const { data, error } = await supabase
      .from('comments').select('*').eq('user_id', userId);
    if (error) throw error;
    res.status(200).json((data || []).map(serializeComment));
  } catch (err) {
    next(err);
  }
};
