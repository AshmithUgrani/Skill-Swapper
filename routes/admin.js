
const express = require('express');
const router = express.Router();
const ensureAdmin = require('../middleware/admin');

const User = require('../models/User');
const Profile = require('../models/Profile');
const Review = require('../models/Review');
const Request = require('../models/Request');

router.get('/dashboard', ensureAdmin, async (req, res) => {
  try {

    const totalUsers = await User.countDocuments();
    const totalProfiles = await Profile.countDocuments();
    const totalReviews = await Review.countDocuments();
    const totalRequests = await Request.countDocuments();

    const offeredSkills = await Profile.aggregate([
      { $group: { _id: "$skillOffered", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const wantedSkills = await Profile.aggregate([
      { $group: { _id: "$skillWanted", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.render('admin/dashboard', {
      totalUsers,
      totalProfiles,
      totalReviews,
      totalRequests,
      offeredSkills,
      wantedSkills
    });

  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
});

module.exports = router;