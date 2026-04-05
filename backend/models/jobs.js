const mongoose = require('mongoose');

const jobsSchema = new mongoose.Schema({
    title: { type: String, required: true },
    details : {type : String},
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('jobs', jobsSchema);