const mongoose = require("mongoose");

const EmployeeSchema = new mongoose.Schema({
  name: { type: String, required: true },   // 👈 currently you use this
  username: { type: String },               // 👈 add this if you want consistency
  email: { type: String, required: true },
  phone: String,
  experience: String,
  empId: { type: String, unique: true },
  password: { type: String, required: true },
});
module.exports = mongoose.model("Employee", EmployeeSchema);
