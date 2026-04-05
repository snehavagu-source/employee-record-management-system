const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Employee = require('./models/Employee');
const jobs = require('./models/jobs');
const UserAttendance = require('./models/UserAttendance');

const app = express();
app.use(express.json());
app.use(cors());

// Database Connection
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/employeeDB")
    .then(() => console.log("✅ MongoDB Connected!"))
    .catch(err => console.log("❌ DB Error:", err));

// Routes
app.post('/api/signup', async (req, res) => {
    try {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);
        const newUser = new User({ username: req.body.username, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: "Success!" });
    } catch (err) {
        res.status(500).json({ error: "Failed" }); }
});

app.post('/api/login', async (req, res) => {
    try {
        const user = await User.findOne({ username: req.body.username });
        if (!user) return res.status(400).json({ message: "User not found" });
        const isMatch = await bcrypt.compare(req.body.password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });
        res.json({ message: "Login successful" });
    } catch (err) { res.status(500).json({ error: "Login Failed" }); }
});

// 📌 Get user details using username
app.get('/api/user/:username', async (req, res) => {
    try {
        const { username } = req.params;

        if (!username) {
            return res.status(400).json({ message: "Username is required" });
        }

        // 🔎 Find user
        const user = await User.findOne({ username });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // 🚫 Don't send password
        const userData = {
            username: user.username,
            id: user._id
        };

        res.status(200).json({
            message: "User fetched successfully",
            data: userData
        });

    } catch (err) {
        console.log("Error fetching user:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

app.post('/api/add/employee', async (req, res) => {
    try {
        const newEmp = new Employee(req.body);
        await newEmp.save();
        res.status(201).json(newEmp);
    } catch (err) { res.status(500).json({ error: "Save Failed" }); }
});

app.get('/api/get/employees', async (req, res) => {
    const emps = await Employee.find();
    res.json(emps);
});

app.get('/api/get/employee/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);

        if (!employee) {
            return res.status(404).json({ message: "Employee not found" });
        }

        res.json(employee);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch employee" });
    }
});

app.delete('/api/delete/employee/:id', async (req, res) => {
    try {
        const deletedEmployee = await Employee.findByIdAndDelete(req.params.id);

        if (!deletedEmployee) {
            return res.status(404).json({ message: "Employee not found" });
        }

        res.json({ message: "Employee deleted successfully" });

    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});


// Job Routes
app.post('/api/add/job', async (req, res) => {
    try {
        const newJob = new jobs(req.body);
        await newJob.save();
        res.status(201).json(newJob);
    } catch (err) { 
        console.log("Error saving job:", err);
        res.status(500).json({ error: "Save Failed" }); }
});

app.put('/api/update/job/:id', async (req, res) => {
    try {
        console.log("Updating job with ID:", req.params.id);
        console.log("Updating job with ID:", req.body);
        const updatedJob = await jobs.findByIdAndUpdate(
            req.params.id,      // job id from URL
            req.body,           // updated data
            { new: true }       // return updated document
        );

        if (!updatedJob) {
            return res.status(404).json({ error: "Job not found" });
        }

        res.status(200).json(updatedJob);

    } catch (err) {
        console.log("Error updating job:", err);
        res.status(500).json({ error: "Update Failed" });
    }
});

app.get('/api/get/jobs', async (req, res) => {
    const jobList = await jobs.find();
    res.json(jobList);
});

// attendance route
app.post('/api/attendance', async (req, res) => {
    try {

        const { username, phone, action } = req.body;

        if (!username || !action) {
            return res.status(400).json({ message: "Username and action required" });
        }

        // 🔥 Get today's start & end time
        const startOfDay = new Date();
        startOfDay.setHours(0,0,0,0);

        const endOfDay = new Date();
        endOfDay.setHours(23,59,59,999);

        // 🔎 Check if attendance already exists today
        const existingAttendance = await UserAttendance.findOne({
            username: username,
            checkInTime: { $gte: startOfDay, $lte: endOfDay }
        });

        // ===========================
        // ✅ CHECK-IN LOGIC
        // ===========================
        if (action === "checkin") {

            if (existingAttendance) {
                return res.status(400).json({
                    message: "Already checked in today"
                });
            }

            const newAttendance = new UserAttendance({
                username,
                phone,
                checkInTime: new Date()
            });

            await newAttendance.save();

            return res.status(201).json({
                message: "Check-in successful",
                data: newAttendance
            });
        }

        // ===========================
        // ✅ CHECK-OUT LOGIC
        // ===========================
        if (action === "checkout") {

            if (!existingAttendance) {
                return res.status(400).json({
                    message: "No check-in found for today"
                });
            }

            if (existingAttendance.checkOutTime) {
                return res.status(400).json({
                    message: "Already checked out"
                });
            }

            existingAttendance.checkOutTime = new Date();
            await existingAttendance.save();

            return res.status(200).json({
                message: "Check-out successful",
                data: existingAttendance
            });
        }

        res.status(400).json({ message: "Invalid action" });

    } catch (error) {
        console.log("Error saving attendance:", error);
        res.status(500).json({ message: "Server Error" });
    }
});


// 📌 Get attendance of a specific user
app.get('/api/attendance/:username', async (req, res) => {
    try {
        const { username } = req.params;

        if (!username) {
            return res.status(400).json({ message: "Username is required" });
        }

        // 🔎 Find all attendance records for this user
        const attendance = await UserAttendance.find({ username })
                                               .sort({ checkInTime: -1 });

        if (!attendance || attendance.length === 0) {
            return res.status(404).json({
                message: "No attendance records found"
            });
        }

        res.status(200).json({
            message: "Attendance fetched successfully",
            data: attendance
        });

    } catch (error) {
        console.log("Error fetching attendance:", error);
        res.status(500).json({ message: "Server Error" });
    }
});

app.get('/api/attendance', async (req, res) => {
    try {
        const attendanceRecords = await UserAttendance.find();
        res.json(attendanceRecords);
    } catch (err) {
        console.log("Error fetching attendance:", err);
        res.status(500).json({ error: "Failed to fetch attendance" });
    }       
});

app.listen(5000, () => console.log("🚀 Server running on 5000"));