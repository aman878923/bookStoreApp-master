import "dotenv/config";
import mongoose from "mongoose";
import User from "../model/user.model.js";

if (!process.env.MongoDBURI) {
  console.error("MongoDBURI is required");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MongoDBURI, { authSource: "admin" });
  const indexes = await User.collection.indexes();
  const index = indexes.find((item) => item.name === "username_1");
  if (!index) {
    console.log("Legacy username_1 index does not exist; no changes made.");
  } else if (
    index.unique === true &&
    Object.keys(index.key).length === 1 &&
    index.key.username === 1
  ) {
    await User.collection.dropIndex(index.name);
    console.log("Removed legacy unique username_1 index.");
  } else {
    throw new Error("username_1 has unexpected properties; inspect it before removing it.");
  }
} catch (error) {
  console.error("Username index migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
