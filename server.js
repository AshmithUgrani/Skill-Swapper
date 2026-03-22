require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const flash = require('express-flash');
const methodOverride = require('method-override');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

/* ✅ FIXED CORS */
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// DB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log('MongoDB Error:', err));

// Passport
require('./config/passport')(passport);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI
  }),
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

app.use((req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  res.locals.error = req.flash('error');
  next();
});

// Routes
app.get('/', (req, res) => res.render('home'));

app.use('/auth', require('./routes/auth'));
app.use('/profile', require('./routes/profile'));
app.use('/match', require('./routes/match'));
app.use('/chat', require('./routes/chat'));
app.use('/reviews', require('./routes/review'));
app.use('/admin', require('./routes/admin'));
app.use('/video', require('./routes/video'));

// ================= SOCKET =================

io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  // ================= CHAT =================
  socket.on("join-chat", (roomId) => {
    socket.join(roomId);
    console.log("Joined chat:", roomId);
  });

  socket.on("send-message", (data) => {
    socket.to(data.roomId).emit("receive-message", data);
  });

  // ================= CALL =================
  socket.on("call-user", ({ roomId, callerName }) => {
    socket.to(roomId).emit("incoming-call", { roomId, callerName });
  });

  // socket.on("call-accepted", ({ roomId }) => {
  //   io.to(roomId).emit("call-started");
  // });

  socket.on("call-accepted", ({ roomId, callerId }) => {
  io.to(roomId).emit("call-started", { callerId });
});

  socket.on("call-rejected", ({ roomId }) => {
    socket.to(roomId).emit("call-rejected");
  });

  // ================= VIDEO =================
  socket.on("join-video", (roomId) => {
  const room = io.sockets.adapter.rooms.get(roomId);

  if (room && room.size >= 2) {
    console.log("Room full");
    socket.emit("room-full");
    return;
  }

  socket.join(roomId);

  const clients = io.sockets.adapter.rooms.get(roomId);
  const count = clients ? clients.size : 0;

  console.log("Users in video room:", count);

  io.to(roomId).emit("user-count", count);
});

socket.on("disconnect", () => {
  console.log("User disconnected:", socket.id);
});

  socket.on("offer", ({ roomId, offer }) => {
    socket.to(roomId).emit("offer", offer);
  });

  socket.on("answer", ({ roomId, answer }) => {
    socket.to(roomId).emit("answer", answer);
  });

  socket.on("ice-candidate", ({ roomId, candidate }) => {
    socket.to(roomId).emit("ice-candidate", candidate);
  });

});

// Server start
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});