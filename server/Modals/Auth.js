import mongoose from "mongoose";
const userschema = mongoose.Schema({
  email: { type: String, required: true },
  name: { type: String },
  channelname: { type: String },
  description: { type: String },
  image: { type: String },
  joinedon: { type: Date, default: Date.now },
  plan: { type: String, default: "Free" },
  state: { type: String, default: "" },
  downloadsToday: { type: Number, default: 0 },
  lastDownloadDate: { type: Date },
});

export default mongoose.model("user", userschema);
