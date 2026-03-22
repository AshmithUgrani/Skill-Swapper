const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Request = require('../models/Request');
const { ensureAuthenticated } = require('../middleware/auth');

router.post('/add/:userId', ensureAuthenticated, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const reviewedUserId = req.params.userId;

    // Prevent self review
    if (reviewedUserId === req.user.id.toString()) {
      return res.redirect('/profile');
    }

    // Must be accepted connection
    const accepted = await Request.findOne({
      $or: [
        { sender: req.user.id, receiver: reviewedUserId, status: 'accepted' },
        { sender: reviewedUserId, receiver: req.user.id, status: 'accepted' }
      ]
    });

    if (!accepted) {
      return res.redirect('/match');
    }

    // Prevent duplicate review
    const existingReview = await Review.findOne({
      reviewer: req.user.id,
      reviewedUser: reviewedUserId
    });

    if (existingReview) {
      return res.redirect(`/profile/${reviewedUserId}`);
    }

    await Review.create({
      reviewer: req.user.id,
      reviewedUser: reviewedUserId,
      rating,
      comment
    });

    res.redirect(`/profile/${reviewedUserId}`);

  } catch (err) {
    console.error(err);
    res.redirect('/match');
  }
});

module.exports = router;