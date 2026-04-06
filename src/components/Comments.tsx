import React, { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { formatDistanceToNow } from "date-fns";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { toast } from "sonner";
import { ThumbsUp, ThumbsDown, Globe2 } from "lucide-react";

interface Comment {
  _id: string;
  videoid: string;
  userid: string;
  commentbody: string;
  usercommented: string;
  commentedon: string;
  city?: string;
  likes?: string[];
  dislikes?: string[];
  translatedText?: string;
}

const Comments = ({ videoId }: any) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const { user } = useUser();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadComments();
  }, [videoId]);

  const loadComments = async () => {
    try {
      const res = await axiosInstance.get(`/comment/${videoId}`);
      setComments(res.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading history...</div>;
  }

  const handleSubmitComment = async () => {
    if (!user || !newComment.trim()) return;

    if (/[^a-zA-Z0-9 ?.,!\n\r-]/.test(newComment)) {
      toast.error("Special characters are not allowed!");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await axiosInstance.post("/comment/postcomment", {
        videoid: videoId,
        userid: user.result._id,
        commentbody: newComment,
        usercommented: user.result.name,
        city: user.result.state || "Unknown",
      });
      if (res.data.comment) {
        toast.success("Comment added!");
        loadComments();
      }
      setNewComment("");
    } catch (error: any) {
      console.error("Error adding comment:", error);
      toast.error(error.response?.data?.message || "Failed to add comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (comment: Comment) => {
    setEditingCommentId(comment._id);
    setEditText(comment.commentbody);
  };

  const handleUpdateComment = async () => {
    if (!editText.trim()) return;
    try {
      const res = await axiosInstance.post(
        `/comment/editcomment/${editingCommentId}`,
        { commentbody: editText }
      );
      if (res.data) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === editingCommentId ? { ...c, commentbody: editText } : c
          )
        );
        setEditingCommentId(null);
        setEditText("");
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await axiosInstance.delete(`/comment/deletecomment/${id}`);
      if (res.data.comment) {
        setComments((prev) => prev.filter((c) => c._id !== id));
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleLike = async (id: string) => {
    if (!user) return toast.error("Login to like");
    try {
      const res = await axiosInstance.post(`/comment/like/${id}`, { userId: user.result._id });
      setComments((prev) => prev.map((c) => c._id === id ? { ...c, likes: res.data.likes, dislikes: res.data.dislikes } : c));
    } catch (e) {
      console.error(e);
    }
  };

  const handleDislike = async (id: string) => {
    if (!user) return toast.error("Login to dislike");
    try {
      const res = await axiosInstance.post(`/comment/dislike/${id}`, { userId: user.result._id });
      if (res.data.deleted) {
        toast.success("Comment auto-deleted due to dislikes.");
        setComments((prev) => prev.filter((c) => c._id !== id));
      } else {
        setComments((prev) => prev.map((c) => c._id === id ? { ...c, likes: res.data.likes, dislikes: res.data.dislikes } : c));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleTranslate = async (id: string, text: string) => {
    toast.loading("Translating...", { id: "trans" });
    try {
      const res = await axiosInstance.post("/comment/translate", { text, targetLanguage: "hi" });
      setComments((prev) => prev.map((c) => c._id === id ? { ...c, translatedText: res.data.translatedText } : c));
      toast.success("Translated!", { id: "trans" });
    } catch (e) {
      console.error(e);
      toast.error("Translation failed", { id: "trans" });
    }
  };

  return (
    <div className="space-y-6" id="comments-section">
      <h2 className="text-xl font-semibold">{comments.length} Comments</h2>

      {user && (
        <div className="flex gap-4">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user.result?.image || ""} />
            <AvatarFallback>{user.result?.name?.[0] || "U"}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Textarea
              placeholder="Add a comment... (No special chars allowed)"
              value={newComment}
              onChange={(e: any) => setNewComment(e.target.value)}
              className="min-h-[80px] resize-none border-0 border-b-2 border-gray-300 dark:border-gray-700 rounded-none focus-visible:ring-0 bg-transparent"
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="ghost"
                onClick={() => setNewComment("")}
                disabled={!newComment.trim()}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitComment}
                disabled={!newComment.trim() || isSubmitting}
              >
                Comment
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="space-y-6 mt-6">
        {comments.length === 0 ? (
          <p className="text-sm text-gray-500 italic">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} className="flex gap-4 group">
              <Avatar className="w-10 h-10">
                <AvatarImage src="/placeholder.svg?height=40&width=40" />
                <AvatarFallback>{comment.usercommented?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm">
                    {comment.usercommented}
                  </span>
                  <span className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(comment.commentedon))} ago
                  </span>
                  {comment.city && (
                    <span className="text-xs bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                      📍 {comment.city}
                    </span>
                  )}
                </div>

                {editingCommentId === comment._id ? (
                  <div className="space-y-2 mt-2">
                    <Textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="bg-transparent"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        onClick={handleUpdateComment}
                        disabled={!editText.trim()}
                        size="sm"
                      >
                        Save
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditText("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-[15px]">{comment.commentbody}</p>
                    {comment.translatedText && (
                      <p className="text-[15px] mt-1 text-blue-600 dark:text-blue-400 border-l-2 pl-2 border-blue-500">
                        {comment.translatedText}
                      </p>
                    )}

                    <div className="flex items-center gap-4 mt-3">
                      <button onClick={() => handleLike(comment._id)} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-black dark:hover:text-white transition group/btn">
                        <ThumbsUp className={`w-4 h-4 ${comment.likes?.includes(user?.result?._id) ? "fill-black dark:fill-white text-black dark:text-white" : ""}`} /> 
                        {comment.likes?.length || 0}
                      </button>
                      <button onClick={() => handleDislike(comment._id)} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-black dark:hover:text-white transition group/btn">
                        <ThumbsDown className={`w-4 h-4 ${comment.dislikes?.includes(user?.result?._id) ? "fill-black dark:fill-white text-black dark:text-white" : ""}`} /> 
                        {comment.dislikes?.length || 0}
                      </button>
                      
                      <button onClick={() => handleTranslate(comment._id, comment.commentbody)} className="flex items-center gap-1.5 text-xs text-blue-500 hover:text-blue-600 transition">
                        <Globe2 className="w-4 h-4" /> Translate
                      </button>

                      {comment.userid === user?.result?._id && (
                        <div className="flex gap-3 text-xs text-gray-500 ml-4 opacity-0 group-hover:opacity-100 transition duration-200">
                          <button onClick={() => handleEdit(comment)} className="hover:text-black dark:hover:text-white">
                            Edit
                          </button>
                          <button onClick={() => handleDelete(comment._id)} className="hover:text-red-500 hidden group-hover:block">
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Comments;
