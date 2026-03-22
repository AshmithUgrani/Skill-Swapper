const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');


router.get('/:roomId', ensureAuthenticated, (req, res) => {
  res.render('video-room', {
    roomId: req.params.roomId,
    user: req.user
  });
});

module.exports = router;