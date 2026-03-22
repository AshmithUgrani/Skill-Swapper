const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  skillOffered: {
    type: String,
    default: ''
  },

  skillWanted: {
    type: String,
    default: ''
  },

  bio: String,
  experience: String,
  availability: String,

  learningMode: {
    type: Boolean,
    default: false
  },

  mentorAvailable: {
    type: Boolean,
    default: false
  }

}, { timestamps: true });

module.exports = mongoose.model('Profile', profileSchema);