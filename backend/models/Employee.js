const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    department: String,
    position: String,
    salary: Number,
    joiningDate: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Employee', EmployeeSchema);