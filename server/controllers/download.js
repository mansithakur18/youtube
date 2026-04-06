import Auth from "../Modals/Auth.js";

export const checkDownloadLimit = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await Auth.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.plan !== "Free") {
      return res.status(200).json({ allowed: true, message: "Unlimited downloads for premium" });
    }

    const today = new Date().setHours(0, 0, 0, 0);
    const lastDownloadDate = user.lastDownloadDate ? new Date(user.lastDownloadDate).setHours(0, 0, 0, 0) : null;

    if (lastDownloadDate === today) {
      if (user.downloadsToday >= 1) {
        return res.status(403).json({ allowed: false, message: "Daily download limit reached for free plan" });
      }
      user.downloadsToday += 1;
    } else {
      user.downloadsToday = 1;
      user.lastDownloadDate = new Date();
    }

    await user.save();
    return res.status(200).json({ allowed: true, message: "Download allowed" });

  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};
