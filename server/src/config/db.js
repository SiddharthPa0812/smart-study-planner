import mongoose from "mongoose";

export const connectDB = async () => {
  const mongoUri =
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart-study-planner";
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  return mongoUri;
};
