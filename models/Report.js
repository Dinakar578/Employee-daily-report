const mongoose = require("mongoose");

const ReportSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true
  },
  date: { type: Date, required: true },
  workSummary: { type: String, required: true },
  blockers: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Report = mongoose.model("Report", ReportSchema);
module.exports = Report;
