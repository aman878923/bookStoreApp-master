import bcryptjs from "bcryptjs";
import User from "../model/user.model.js";
import { resolveAdminSeedConfig } from "../utils/validation.js";

const seedAdmin = async () => {
  const config = resolveAdminSeedConfig(process.env);

  if (config.action === "skip") {
    return;
  }

  if (config.action === "invalid") {
    console.warn(`Admin seed skipped: ${config.reason}`);
    return;
  }

  try {
    const existingUser = await User.findOne({ email: config.email });

    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log(`Admin account already exists for ${config.email}`);
        return;
      }

      existingUser.role = "admin";
      await existingUser.save();
      console.log(`Promoted existing user ${config.email} to admin`);
      return;
    }

    if (!config.password) {
      console.warn(
        `Admin seed skipped: ${config.email} does not exist yet and ADMIN_PASSWORD is not set`
      );
      return;
    }

    if (config.password.length < 8) {
      console.warn(
        "Admin seed skipped: ADMIN_PASSWORD must be at least 8 characters long"
      );
      return;
    }

    const hashedPassword = await bcryptjs.hash(config.password, 10);
    await User.create({
      fullname: config.fullname,
      email: config.email,
      password: hashedPassword,
      role: "admin",
    });

    console.log(`Admin account seeded successfully for ${config.email}`);
  } catch (error) {
    console.error("Error seeding admin account:", error);
  }
};

export default seedAdmin;
