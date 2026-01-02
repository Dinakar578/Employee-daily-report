const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const AdminSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

// ✅ Ensure default admin account exists
AdminSchema.statics.createDefaultAdmin = async function () {
  const existing = await this.findOne({ username: "admin" });
  if (!existing) {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await this.create({ username: "admin", password: hashedPassword });
    console.log("✅ Default admin created (username: admin, password: admin123)");
  }
};

const Admin = mongoose.model("Admin", AdminSchema);
module.exports = Admin;

// Create default admin automatically
(async () => {
  await Admin.createDefaultAdmin();
})();
