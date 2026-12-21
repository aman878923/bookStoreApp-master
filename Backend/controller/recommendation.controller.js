import mongoose from "mongoose";
import Book from "../model/book.model.js";
import UserActivity from "../model/userActivity.model.js";

const getPopularBooks = async (excludeIds = [], limit = 10) => {
  const objectIds = excludeIds
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const pipeline = [];
  if (objectIds.length > 0) {
    pipeline.push({ $match: { _id: { $nin: objectIds } } });
  }
  pipeline.push(
    { $addFields: { reviewCount: { $size: { $ifNull: ["$reviews", []] } } } },
    { $sort: { reviewCount: -1, _id: 1 } },
    { $limit: limit }
  );
  return Book.aggregate(pipeline);
};

export const getRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;
    if (req.params.userId && req.params.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access recommendations for this user",
      });
    }
    
    // 1. Get user's category preferences based on activities
    const userActivities = await UserActivity.find({ userId })
      .populate('bookId', 'category')
      .sort('-timestamp');
    
    if (userActivities.length === 0) {
      // If no activities, return popular books
      const popularBooks = await getPopularBooks([], 10);
      return res.status(200).json({
        success: true,
        recommendations: popularBooks,
        type: "popular"
      });
    }
    
    // 2. Calculate category preferences
    const categoryCount = {};
    userActivities.forEach(activity => {
      if (activity.bookId && activity.bookId.category) {
        const category = activity.bookId.category;
        
        // Weight different activities
        let weight = 1;
        if (activity.activityType === "purchase") weight = 5;
        if (activity.activityType === "review") weight = 3;
        if (activity.activityType === "wishlist") weight = 2;
        
        // Add rating bonus if available
        if (activity.rating) weight += activity.rating;
        
        categoryCount[category] = (categoryCount[category] || 0) + weight;
      }
    });
    
    // 3. Sort categories by preference
    const preferredCategories = Object.entries(categoryCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(entry => entry[0]);
    
    // 4. Get books from preferred categories that user hasn't interacted with
    const userBookIds = [
      ...new Set(
        userActivities
          .map(activity => activity.bookId ? activity.bookId._id.toString() : null)
          .filter(id => id !== null)
      )
    ];
    
    const recommendations = preferredCategories.length > 0
      ? await Book.find({
          category: { $in: preferredCategories },
          _id: { $nin: userBookIds }
        }).limit(10)
      : [];
    
    // 5. If not enough recommendations, add some popular books without duplicates
    if (recommendations.length < 5) {
      const excludeIds = [
        ...userBookIds,
        ...recommendations.map((book) => book._id.toString())
      ];
      const popularBooks = await getPopularBooks(
        excludeIds,
        10 - recommendations.length
      );
      
      recommendations.push(...popularBooks);
    }
    
    res.status(200).json({
      success: true,
      recommendations,
      preferredCategories,
      type: "personalized"
    });
  } catch (error) {
    console.error("Recommendation error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating recommendations",
      error: error.message
    });
  }
};
