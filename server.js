const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const dotenv = require("dotenv");
const bcrypt = require("bcrypt");
const cors = require("cors");
const path = require("path");

const Employee = require("./models/Employee");
const Admin = require("./models/Admin");

dotenv.config();
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Allow frontend requests
app.use(cors({ origin: "http://localhost:3000", credentials: true }));

// ✅ Session setup
app.use(
  session({
    secret: process.env.SESSION_SECRET || "mysecret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: "sessions",
    }),
    cookie: { maxAge: 1000 * 60 * 60 }, // 1hr
  })
);

// ✅ Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.error("Mongo Error:", err));

// ✅ Serve static frontend files from public folder
app.use(express.static(path.join(__dirname, "public")));

// ========== MODELS ==========
const ReportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" },
  date: { type: Date, default: Date.now },
  workSummary: String,
  blockers: String,
});

const Report = mongoose.model("Report", ReportSchema);

// ========== ROUTES ==========

// Register Employee
app.post("/api/employees/register", async (req, res) => {
  try {
    const { name, email, empId, password } = req.body;

    const existing = await Employee.findOne({ empId });
    if (existing) return res.status(400).json({ message: "Employee ID already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const employee = new Employee({
      name,
      email,
      empId,
      password: hashedPassword,
    });

    await employee.save();
    res.json({ message: "Employee registered successfully" });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
});

// Employee Login
app.post("/api/employees/login", async (req, res) => {
  try {
    const { empId, password } = req.body;

    const employee = await Employee.findOne({ empId });
    if (!employee) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    req.session.user = { id: employee._id, empId: employee.empId };
    res.json({ message: "Login successful", empId: employee.empId });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});
// Submit Daily Report (Employee)
app.post("/api/reports", async (req, res) => {
  try {
    if (!req.session.user) return res.status(403).json({ message: "Unauthorized" });

    const { date, workSummary } = req.body;

    const report = new Report({
      user: req.session.user.id,
      date: date ? new Date(date) : Date.now(),
      workSummary,
    });

    await report.save();
    res.json({ success: true, message: "Report submitted successfully" });
  } catch (err) {
    console.error("Report Error:", err);
    res.status(500).json({ success: false, message: "Error submitting report" });
  }
});
// Get employee's own reports
app.get("/api/reports/mine", async (req, res) => {
  try {
    if (!req.session.user) return res.status(403).json({ message: "Unauthorized" });

    const reports = await Report.find({ user: req.session.user.id }).sort({ date: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: "Error fetching reports" });
  }
});

// Admin Login
app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    req.session.admin = { id: admin._id, username: admin.username };
    res.json({ message: "Admin login successful" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Get all employees (Admin only)
app.get("/api/users", async (req, res) => {
  if (!req.session.admin) return res.status(403).json({ message: "Unauthorized" });

  const employees = await Employee.find().select("name email empId");
  res.json(employees);
});

// Get all reports (Admin only)
app.get("/api/reports", async (req, res) => {
  if (!req.session.admin) return res.status(403).json({ message: "Unauthorized" });

  const reports = await Report.find()
    .populate("user", "name empId")
    .sort({ date: -1 });

  const formattedReports = reports.map(r => ({
    username: r.user?.name || "Unknown",
    empId: r.user?.empId || "-",
    date: r.date,
    workSummary: r.workSummary,
    blockers: r.blockers,
  }));

  res.json(formattedReports);
});

// ✅ Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
