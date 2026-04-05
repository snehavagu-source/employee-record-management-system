const mongoose = require('mongoose');

const userAttendanceSchema = new mongoose.Schema({
    username: { type: String, required: true },
    phone: String,
    checkInTime : { type: Date, default: Date.now },
    checkOutTime: {type: Date, default: null}
});

module.exports = mongoose.model('UserAttendance', userAttendanceSchema);