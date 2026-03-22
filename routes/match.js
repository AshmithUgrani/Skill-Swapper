// routes/match.js

const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const Profile = require('../models/Profile');
const Request = require('../models/Request');
const Review = require('../models/Review');


// ================= FIND MATCHES =================
router.get('/', ensureAuthenticated, async (req, res) => {
  try {

    const myProfile = await Profile.findOne({ user: req.user.id });

    if (!myProfile) {
      req.flash('error_msg', 'Please create your profile first');
      return res.redirect('/profile/create');
    }

    const allProfiles = await Profile.find({
      user: { $ne: req.user.id }
    }).populate('user');

    const sentRequests = await Request.find({ sender: req.user.id });
    const receivedRequests = await Request.find({ receiver: req.user.id });

    const perfectMatches = [];
    const partialMatches = [];

    for (let profile of allProfiles) {

      if (!profile.user) continue;

      const offered = (profile.skillOffered || '').toLowerCase().trim();
const wanted = (profile.skillWanted || '').toLowerCase().trim();

const myOffered = (myProfile.skillOffered || '').toLowerCase().trim();
const myWanted = (myProfile.skillWanted || '').toLowerCase().trim();

const isPerfect =
  !profile.learningMode &&
  !myProfile.learningMode &&
  offered === myWanted &&
  wanted === myOffered;

const isPartial =
  offered === myWanted ||
  wanted === myOffered;

      // ================= REQUEST STATUS =================
      const sentRequest = sentRequests.find(
        r => r.receiver.toString() === profile.user._id.toString()
      );

      const receivedRequest = receivedRequests.find(
        r => r.sender.toString() === profile.user._id.toString()
      );

      let requestStatus = null;
      let requestId = null;

      if (sentRequest) {
        requestStatus = 'sent_' + sentRequest.status;
        requestId = sentRequest._id;
      } else if (receivedRequest) {
        requestStatus = 'received_' + receivedRequest.status;
        requestId = receivedRequest._id;
      }

      // ================= REVIEWS =================
      const reviews = await Review.find({
        reviewedUser: profile.user._id
      });

      const avgRating = reviews.length
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

      const matchData = {
        profile,
        user: profile.user,
        avgRating,
        reviewCount: reviews.length,
        requestStatus,
        requestId
      };

      if (isPerfect) {
        perfectMatches.push(matchData);
      } else if (isPartial) {
        partialMatches.push(matchData);
      }
    }

    res.render('find-match', {
      myProfile,
      perfectMatches,
      partialMatches
    });

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error finding matches');
    res.redirect('/');
  }
});


// ================= SEND REQUEST =================
router.post('/request/:userId', ensureAuthenticated, async (req, res) => {
  try {

    const receiverId = req.params.userId;

    if (receiverId === req.user.id.toString()) {
      req.flash('error_msg', 'Cannot send request to yourself');
      return res.redirect('/match');
    }

    const existingRequest = await Request.findOne({
      $or: [
        { sender: req.user.id, receiver: receiverId },
        { sender: receiverId, receiver: req.user.id }
      ]
    });

    if (existingRequest) {
      req.flash('error_msg', 'Request already exists');
      return res.redirect('/match');
    }

    const newRequest = new Request({
      sender: req.user.id,
      receiver: receiverId,
      status: 'pending'
    });

    await newRequest.save();

    req.flash('success_msg', 'Request sent successfully');
    res.redirect('/match');

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error sending request');
    res.redirect('/match');
  }
});


// ================= ACCEPT REQUEST =================
router.post('/accept/:requestId', ensureAuthenticated, async (req, res) => {
  try {

    const request = await Request.findById(req.params.requestId);

    if (!request) {
      req.flash('error_msg', 'Request not found');
      return res.redirect('/match');
    }

    if (request.receiver.toString() !== req.user.id.toString()) {
      req.flash('error_msg', 'Unauthorized action');
      return res.redirect('/match');
    }

    request.status = 'accepted';
    await request.save();

    req.flash('success_msg', 'Request accepted! You can now chat.');
    res.redirect(`/chat?with=${request.sender}`);

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error accepting request');
    res.redirect('/match');
  }
});


// ================= REJECT REQUEST =================
router.post('/reject/:requestId', ensureAuthenticated, async (req, res) => {
  try {

    const request = await Request.findById(req.params.requestId);

    if (!request) {
      req.flash('error_msg', 'Request not found');
      return res.redirect('/match');
    }

    if (request.receiver.toString() !== req.user.id.toString()) {
      req.flash('error_msg', 'Unauthorized action');
      return res.redirect('/match');
    }

    request.status = 'rejected';
    await request.save();

    req.flash('success_msg', 'Request rejected');
    res.redirect('/match');

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error rejecting request');
    res.redirect('/match');
  }
});


module.exports = router;