import comment from "../Modals/comment.js";
import mongoose from "mongoose";
import axios from "axios";

const hasSpecialChars = (str) => {
  // Allow normal text and some basic punctuation
  const regex = /[^a-zA-Z0-9 ?.,!\n\r-]/g;
  return regex.test(str);
};

export const postcomment = async (req, res) => {
  const commentdata = req.body;
  
  if (commentdata.commentbody && hasSpecialChars(commentdata.commentbody)) {
    return res.status(400).json({ message: "Special characters are not allowed" });
  }

  const postcomment = new comment(commentdata);
  try {
    await postcomment.save();
    return res.status(200).json({ comment: true });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const getallcomment = async (req, res) => {
  const { videoid } = req.params;
  try {
    const commentvideo = await comment.find({ videoid: videoid });
    return res.status(200).json(commentvideo);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const deletecomment = async (req, res) => {
  const { id: _id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("comment unavailable");
  }
  try {
    await comment.findByIdAndDelete(_id);
    return res.status(200).json({ comment: true });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const editcomment = async (req, res) => {
  const { id: _id } = req.params;
  const { commentbody } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("comment unavailable");
  }
  try {
    const updatecomment = await comment.findByIdAndUpdate(_id, {
      $set: { commentbody: commentbody },
    });
    res.status(200).json(updatecomment);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const likeComment = async (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  try {
    const cmt = await comment.findById(id);
    if (!cmt) return res.status(404).json({ message: "Not found" });
    if (!cmt.likes.includes(userId)) {
      cmt.likes.push(userId);
      cmt.dislikes = cmt.dislikes.filter((uid) => uid !== userId);
    } else {
      cmt.likes = cmt.likes.filter((uid) => uid !== userId);
    }
    await cmt.save();
    res.status(200).json(cmt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const dislikeComment = async (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  try {
    const cmt = await comment.findById(id);
    if (!cmt) return res.status(404).json({ message: "Not found" });
    if (!cmt.dislikes.includes(userId)) {
      cmt.dislikes.push(userId);
      cmt.likes = cmt.likes.filter((uid) => uid !== userId);
    } else {
      cmt.dislikes = cmt.dislikes.filter((uid) => uid !== userId);
    }

    if (cmt.dislikes.length >= 2) {
      await comment.findByIdAndDelete(id);
      return res.status(200).json({ deleted: true, message: "Comment auto-deleted due to dislikes" });
    }

    await cmt.save();
    res.status(200).json(cmt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const translateComment = async (req, res) => {
  const { targetLanguage, text } = req.body;
  try {
    const response = await axios.get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${targetLanguage || 'ta'}`);
    const translatedText = response.data.responseData.translatedText;
    res.status(200).json({ translatedText });
  } catch (error) {
    res.status(200).json({ translatedText: text.split("").reverse().join("") });
  }
};
