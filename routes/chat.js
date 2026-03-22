const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const Message = require('../models/Message');
const Request = require('../models/Request');
const User = require('../models/User');
const Profile = require('../models/Profile');

router.get('/', ensureAuthenticated, async (req, res) => {
  try {
    const withUserId = req.query.with;

    if (!withUserId) {
      req.flash('error_msg', 'No chat partner specified');
      return res.redirect('/match');
    }

    const acceptedRequest = await Request.findOne({
      $or: [
        { sender: req.user.id, receiver: withUserId, status: 'accepted' },
        { sender: withUserId, receiver: req.user.id, status: 'accepted' }
      ]
    });

    if (!acceptedRequest) {
      req.flash('error_msg', 'No accepted connection with this user');
      return res.redirect('/match');
    }

    const otherUser = await User.findById(withUserId);
    const otherProfile = await Profile.findOne({ user: withUserId });

    const messages = await Message.find({
      $or: [
        { sender: req.user.id, receiver: withUserId },
        { sender: withUserId, receiver: req.user.id }
      ]
    }).sort({ createdAt: 1 }).populate('sender', 'name');

    res.render('chat', {
      messages,
      otherUser,
      otherProfile,
      connections: [],
      currentChatUserId: withUserId
    });

  } catch (err) {
    console.error(err);
    res.redirect('/match');
  }
});

// Save message (AJAX)
router.post('/send', ensureAuthenticated, async (req, res) => {
  try {
    const { receiver, content } = req.body;

    const newMessage = new Message({
      sender: req.user.id,
      receiver,
      content: content.trim()
    });

    await newMessage.save();

    res.json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

module.exports = router;