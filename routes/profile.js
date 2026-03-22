const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const Profile = require('../models/Profile');
const Review = require('../models/Review');


//  VIEW OWN PROFILE
router.get('/', ensureAuthenticated, async (req, res) => {
  try {

    const profile = await Profile.findOne({ user: req.user.id });

    if (!profile) return res.redirect('/profile/create');

    const reviews = await Review.find({ reviewedUser: req.user.id })
      .populate('reviewer', 'name');

    const avgRating = reviews.length
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.render('profile', {
      profile,
      profileOwner: req.user,
      currentUser: req.user,
      reviews,
      avgRating
    });

  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
});


// CREATE PROFILE PAGE 
router.get('/create', ensureAuthenticated, async (req, res) => {

  const existingProfile = await Profile.findOne({ user: req.user.id });

  if (existingProfile) return res.redirect('/profile');

  res.render('edit-profile', { profile: null, user: req.user });
});


//  CREATE PROFILE 
router.post('/create', ensureAuthenticated, async (req, res) => {
  try {

    const {
      skillOffered,
      skillWanted,
      bio,
      experience,
      availability,
      linkedin
    } = req.body;

    const newProfile = new Profile({
      user: req.user.id,
      skillOffered: req.body.learningMode === 'on' ? '' : skillOffered,
      skillWanted,
      bio,
      experience,
      availability,
      learningMode: req.body.learningMode === 'on',
      mentorAvailable: req.body.mentorAvailable === 'on'
    });

    await newProfile.save();

    req.user.linkedin = linkedin;
    await req.user.save();

    res.redirect('/profile');

  } catch (err) {
    console.error(err);
    res.redirect('/profile/create');
  }
});


// EDIT PROFILE PAGE 
router.get('/edit', ensureAuthenticated, async (req, res) => {

  const profile = await Profile.findOne({ user: req.user.id });

  if (!profile) return res.redirect('/profile/create');

  res.render('edit-profile', { profile, user: req.user });
});


//  UPDATE PROFILE 
router.post('/edit', ensureAuthenticated, async (req, res) => {
  try {

    const {
      skillOffered,
      skillWanted,
      bio,
      experience,
      availability,
      linkedin
    } = req.body;

    const profile = await Profile.findOne({ user: req.user.id });

    if (!profile) return res.redirect('/profile/create');

    profile.skillOffered = req.body.learningMode === 'on'
      ? ''
      : skillOffered;

    profile.skillWanted = skillWanted;
    profile.bio = bio;
    profile.experience = experience;
    profile.availability = availability;
    profile.learningMode = req.body.learningMode === 'on';
    profile.mentorAvailable = req.body.mentorAvailable === 'on';

    await profile.save();

    req.user.linkedin = linkedin;
    await req.user.save();

    res.redirect('/profile');

  } catch (err) {
    console.error(err);
    res.redirect('/profile/edit');
  }
});

// VIEW OTHER PROFILE 
router.get('/:userId', ensureAuthenticated, async (req, res) => {
  try {

    const profile = await Profile.findOne({ user: req.params.userId })
      .populate('user', 'name');

    if (!profile) return res.redirect('/match');

    const reviews = await Review.find({
      reviewedUser: req.params.userId
    }).populate('reviewer', 'name');

    const avgRating = reviews.length
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.render('profile', {
      profile,
      profileOwner: profile.user,
      currentUser: req.user,
      reviews,
      avgRating
    });

  } catch (err) {
    console.error(err);
    res.redirect('/match');
  }
});

module.exports = router;