const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 2802;

// ================== MIDDLEWARE ==================
app.use(cors());
app.use(bodyParser.json());

// 📁 Cho phép truy cập frontend (HTML, JS, CSS)
app.use(express.static(path.join(__dirname, 'frontend')));

// 📁 Cho phép truy cập ảnh poster
app.use('/images', express.static(path.join(__dirname, 'images')));

// 📁 Cho phép truy cập file movies.json
app.use('/movies.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'movies.json'));
});

// ================== FILE PATHS ==================
const userFilePath = path.join(__dirname, 'users.json');
const movieFilePath = path.join(__dirname, 'movies.json');
const roomFilePath = path.join(__dirname, 'rooms.json');
const showtimeFilePath = path.join(__dirname, 'showtimes.json');
const templateFilePath = path.join(__dirname, 'templates.json');

// 🔧 Tạo file JSON nếu chưa tồn tại
const ensureFileExists = (filePath) => {
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, JSON.stringify([]));
};
ensureFileExists(userFilePath);
ensureFileExists(movieFilePath);
ensureFileExists(roomFilePath);
ensureFileExists(showtimeFilePath);

// helper đọc JSON an toàn
function readJson(filePath) {
  try {
    const txt = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(txt || '[]');
  } catch (e) {
    return [];
  }
}
function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// helper generate id
function nextNumericId(items) {
  const nums = items.map(i => Number(i.id)).filter(n => !Number.isNaN(n));
  if (nums.length === 0) return 1;
  return Math.max(...nums) + 1;
}

// ================== USERS ==================

// Đăng ký
app.post('/api/register', (req, res) => {
  const newUser = req.body;
  const requiredFields = ['fullName', 'email', 'dob', 'province', 'username', 'password'];
  for (const field of requiredFields) {
    if (!newUser[field]) {
      return res.status(400).json({ message: `Thiếu trường: ${field}` });
    }
  }

  let users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  if (users.find(u => u.username === newUser.username)) {
    return res.status(409).json({ message: 'Tên đăng nhập đã tồn tại!' });
  }

  users.push(newUser);
  fs.writeFileSync(userFilePath, JSON.stringify(users, null, 2));
  res.status(201).json({ message: 'Đăng ký thành công!' });
});

// Đăng nhập
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Thiếu tên đăng nhập hoặc mật khẩu!' });
  }

  const users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu sai!' });

  res.status(200).json({ message: 'Đăng nhập thành công!' });
});

// Quên mật khẩu
app.post('/api/reset-password', (req, res) => {
  const { username, newPassword } = req.body;
  let users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  const index = users.findIndex(u => u.username === username);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy người dùng!' });

  users[index].password = newPassword;
  fs.writeFileSync(userFilePath, JSON.stringify(users, null, 2));
  res.status(200).json({ message: 'Đổi mật khẩu thành công!' });
});

// CRUD người dùng
app.get('/api/users', (req, res) => res.json(JSON.parse(fs.readFileSync(userFilePath, 'utf8'))));

// 📌 Lấy thông tin 1 người dùng theo username
app.get('/api/users/:username', (req, res) => {
  const username = req.params.username;
  const users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  const user = users.find(u => u.username === username);
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng!' });
  res.status(200).json(user);
});

app.post('/api/users', (req, res) => {
  const newUser = req.body;
  const requiredFields = ['fullName', 'email', 'dob', 'province', 'username', 'password'];
  for (const field of requiredFields) {
    if (!newUser[field]) return res.status(400).json({ message: `Thiếu trường: ${field}` });
  }

  let users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  if (users.find(u => u.username === newUser.username)) {
    return res.status(409).json({ message: 'Tên đăng nhập đã tồn tại!' });
  }
  users.push(newUser);
  fs.writeFileSync(userFilePath, JSON.stringify(users, null, 2));
  res.status(201).json({ message: 'Thêm người dùng thành công!' });
});

app.put('/api/users/:username', (req, res) => {
  const username = req.params.username;
  let users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  const index = users.findIndex(u => u.username === username);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy người dùng!' });

  const updatedUser = {
    ...users[index],
    fullName: req.body.fullName ?? users[index].fullName,
    email: req.body.email ?? users[index].email,
    dob: req.body.dob ?? users[index].dob,
    province: req.body.province ?? users[index].province,
    password: req.body.password ?? users[index].password,
    username: users[index].username // giữ nguyên username cũ
  };

  users[index] = updatedUser;
  fs.writeFileSync(userFilePath, JSON.stringify(users, null, 2));
  res.status(200).json({ message: 'Cập nhật người dùng thành công!' });
});

app.delete('/api/users/:username', (req, res) => {
  const username = req.params.username;
  let users = JSON.parse(fs.readFileSync(userFilePath, 'utf8'));
  const index = users.findIndex(u => u.username === username);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy người dùng!' });

  users.splice(index, 1);
  fs.writeFileSync(userFilePath, JSON.stringify(users, null, 2));
  res.status(200).json({ message: 'Xóa người dùng thành công!' });
});

// ================== MOVIES ==================

// Thêm phim
app.post('/api/movies', (req, res) => {
  const newMovie = req.body;
  const requiredFields = ['id', 'name', 'code', 'poster', 'showCount', 'director', 'actors', 'genre', 'duration', 'language', 'type', 'releaseDate', 'description'];
  for (const field of requiredFields) {
    if (!newMovie[field] || (Array.isArray(newMovie[field]) && !newMovie[field].length)) {
      return res.status(400).json({ message: `Thiếu trường: ${field}` });
    }
  }

  let movies = JSON.parse(fs.readFileSync(movieFilePath, 'utf8'));
  if (movies.some(m => m.id === newMovie.id || m.code === newMovie.code)) {
    return res.status(409).json({ message: 'ID hoặc mã phim đã tồn tại!' });
  }

  movies.push(newMovie);
  fs.writeFileSync(movieFilePath, JSON.stringify(movies, null, 2));
  res.status(201).json({ message: 'Thêm phim thành công!' });
});

// Sửa phim
app.put('/api/movies/:id', (req, res) => {
  const movieId = Number(req.params.id);
  let movies = JSON.parse(fs.readFileSync(movieFilePath, 'utf8'));
  const index = movies.findIndex(m => m.id === movieId);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy phim!' });

  movies[index] = { ...movies[index], ...req.body };
  fs.writeFileSync(movieFilePath, JSON.stringify(movies, null, 2));
  res.status(200).json({ message: 'Sửa phim thành công!' });
});

// Xóa phim
app.delete('/api/movies/:id', (req, res) => {
  const movieId = Number(req.params.id);
  let movies = JSON.parse(fs.readFileSync(movieFilePath, 'utf8'));
  const index = movies.findIndex(m => m.id === movieId);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy phim!' });

  movies.splice(index, 1);
  fs.writeFileSync(movieFilePath, JSON.stringify(movies, null, 2));
  res.status(200).json({ message: 'Xóa phim thành công!' });
});

// ================== ROOMS ==================

// Thêm phòng
app.post('/api/rooms', (req, res) => {
  const body = req.body;
  const newRoom = {
    roomId: body.id,
    roomName: body.name,
    location: body.location,
    type: body.type,
    seatCount: body.seatCount,
    seatLayout: body.seatLayout || [],
    status: body.status,
    startTime: body.startTime,
    endTime: body.endTime
  };

  const requiredFields = ['roomId', 'roomName', 'location', 'type', 'seatCount', 'status', 'startTime', 'endTime'];
  for (const field of requiredFields) {
    if (!newRoom[field] && newRoom[field] !== 0) {
      return res.status(400).json({ message: `Thiếu trường: ${field}` });
    }
  }

  let rooms = JSON.parse(fs.readFileSync(roomFilePath, 'utf8'));
  if (rooms.some(r => r.roomId === newRoom.roomId)) {
    return res.status(409).json({ message: 'Phòng chiếu với ID này đã tồn tại!' });
  }

  rooms.push(newRoom);
  fs.writeFileSync(roomFilePath, JSON.stringify(rooms, null, 2));
  res.status(201).json({ message: 'Thêm phòng chiếu thành công!' });
});

// Lấy danh sách phòng
app.get('/api/rooms', (req, res) => res.json(JSON.parse(fs.readFileSync(roomFilePath, 'utf8'))));

// Lấy chi tiết phòng
app.get('/api/rooms/:id', (req, res) => {
  const roomId = Number(req.params.id);
  const rooms = JSON.parse(fs.readFileSync(roomFilePath, 'utf8'));
  const room = rooms.find(r => r.roomId === roomId);
  if (!room) return res.status(404).json({ message: 'Không tìm thấy phòng chiếu!' });
  res.json(room);
});

// Cập nhật phòng
app.put('/api/rooms/:id', (req, res) => {
  const roomId = Number(req.params.id);
  let rooms = JSON.parse(fs.readFileSync(roomFilePath, 'utf8'));
  const index = rooms.findIndex(r => r.roomId === roomId);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy phòng chiếu!' });

  if (req.body.seatLayout && !Array.isArray(req.body.seatLayout)) {
    return res.status(400).json({ message: 'Bố trí ghế phải là một mảng!' });
  }

  rooms[index] = { ...rooms[index], ...req.body, roomId: rooms[index].roomId };
  fs.writeFileSync(roomFilePath, JSON.stringify(rooms, null, 2));
  res.status(200).json({ message: 'Cập nhật phòng chiếu thành công!' });
});

// Xóa phòng
app.delete('/api/rooms/:id', (req, res) => {
  const roomId = Number(req.params.id);
  let rooms = JSON.parse(fs.readFileSync(roomFilePath, 'utf8'));
  const index = rooms.findIndex(r => r.roomId === roomId);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy phòng chiếu!' });

  rooms.splice(index, 1);
  fs.writeFileSync(roomFilePath, JSON.stringify(rooms, null, 2));
  res.status(200).json({ message: 'Xóa phòng chiếu thành công!' });
});

// ================== SHOWTIMES ==================
app.get('/api/showtimes', (req, res) => {
  res.json(readJson(showtimeFilePath));
});

// Thêm lịch chiếu (chấp nhận payload tối thiểu và tự tạo id / endTime if missing)
app.post('/api/showtimes', (req, res) => {
  const body = req.body || {};
  let showtimes = readJson(showtimeFilePath);

  // Validate minimal fields
  if (!body.movieId) return res.status(400).json({ message: 'Thiếu trường: movieId' });
  if (!body.roomId) return res.status(400).json({ message: 'Thiếu trường: roomId' });
  if (!body.date) return res.status(400).json({ message: 'Thiếu trường: date' });
  if (!body.startTime) return res.status(400).json({ message: 'Thiếu trường: startTime' });

  // create id if missing
  let newId = body.id ?? nextNumericId(showtimes) ?? Date.now();

  // ensure unique id
  if (showtimes.some(s => String(s.id) === String(newId))) {
    // try generate alternative
    newId = Date.now();
    while (showtimes.some(s => String(s.id) === String(newId))) newId += 1;
  }

  // compute endTime if not provided (try to find movie duration)
  let endTime = body.endTime;
  if (!endTime) {
    const movies = readJson(movieFilePath);
    const foundMovie = movies.find(m => String(m.id) === String(body.movieId));
    const duration = foundMovie ? Number(foundMovie.duration || 0) : (body.duration ? Number(body.duration) : 0);
    // add minutes to startTime
    const [h, m] = String(body.startTime).split(':').map(Number);
    const total = h * 60 + m + (isNaN(duration) ? 0 : duration);
    const hh = String(Math.floor((total / 60) % 24)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    endTime = `${hh}:${mm}`;
  }

  const price = (body.price !== undefined) ? Number(body.price) : 0;

  const newShowtime = {
    id: newId,
    movieId: body.movieId,
    movieName: body.movieName ?? '',
    roomId: body.roomId,
    date: body.date,
    startTime: body.startTime,
    endTime: endTime,
    price: price
  };

  showtimes.push(newShowtime);
  writeJson(showtimeFilePath, showtimes);

  return res.status(201).json({ message: 'Thêm lịch chiếu thành công!', showtime: newShowtime });
});

// Lấy chi tiết 1 lịch chiếu (tìm bằng string so sánh)
app.get('/api/showtimes/:id', (req, res) => {
  const idParam = req.params.id;
  const showtimes = readJson(showtimeFilePath);
  const showtime = showtimes.find(s => String(s.id) === String(idParam));
  if (!showtime) return res.status(404).json({ message: 'Không tìm thấy lịch chiếu!' });
  res.json(showtime);
});

// Cập nhật lịch chiếu
app.put('/api/showtimes/:id', (req, res) => {
  const idParam = req.params.id;
  let showtimes = readJson(showtimeFilePath);
  const index = showtimes.findIndex(s => String(s.id) === String(idParam));
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy lịch chiếu!' });

  // merge, but keep original id
  showtimes[index] = { ...showtimes[index], ...req.body, id: showtimes[index].id };
  writeJson(showtimeFilePath, showtimes);
  res.status(200).json({ message: 'Cập nhật lịch chiếu thành công!' });
});

// Xóa lịch chiếu
app.delete('/api/showtimes/:id', (req, res) => {
  const idParam = req.params.id;
  let showtimes = readJson(showtimeFilePath);
  const index = showtimes.findIndex(s => String(s.id) === String(idParam));
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy lịch chiếu!' });

  showtimes.splice(index, 1);
  writeJson(showtimeFilePath, showtimes);
  res.status(200).json({ message: 'Xóa lịch chiếu thành công!' });
});

// ================== TEMPLATES ==================
ensureFileExists(templateFilePath);

// Lấy danh sách vé (có filter theo showtimeId hoặc status)
app.get('/api/templates', (req, res) => {
  let templates = readJson(templateFilePath);
  const { showtimeId, status } = req.query;
  if (showtimeId) {
    templates = templates.filter(t => String(t.showtimeId) === String(showtimeId));
  }
  if (status) {
    templates = templates.filter(t => String(t.status || '').toLowerCase() === String(status).toLowerCase());
  }
  res.json(templates);
});

// Thêm vé mới (mặc định chưa giao dịch)
app.post('/api/templates', (req, res) => {
  const { customerName, movieId, movieName, roomId, roomName, showtimeId, startTime, date, price, seats } = req.body;
  if (!customerName || !movieId || !showtimeId || !Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({ message: 'Thiếu dữ liệu bắt buộc!' });
  }

  let templates = readJson(templateFilePath);
  const newTicket = {
    id: nextNumericId(templates),
    customerName,
    movieId,
    movieName,
    roomId,
    roomName,
    showtimeId,
    startTime,
    date,
    price,
    seats,
    status: "chưa giao dịch" // mặc định
  };
  templates.push(newTicket);
  writeJson(templateFilePath, templates);
  res.status(201).json({ message: 'Đặt vé thành công!', ticket: newTicket });
});

// Cập nhật trạng thái giao dịch
app.put('/api/templates/:id/status', (req, res) => {
  const id = String(req.params.id);
  const { status } = req.body;
  if (!status) return res.status(400).json({ message: 'Thiếu trạng thái!' });

  let templates = readJson(templateFilePath);
  const index = templates.findIndex(t => String(t.id) === id);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy vé!' });

  templates[index].status = status;
  writeJson(templateFilePath, templates);
  res.status(200).json({ message: 'Cập nhật trạng thái thành công!', ticket: templates[index] });
});

// Xóa vé
app.delete('/api/templates/:id', (req, res) => {
  const id = String(req.params.id);
  let templates = readJson(templateFilePath);
  const index = templates.findIndex(t => String(t.id) === id);
  if (index === -1) return res.status(404).json({ message: 'Không tìm thấy vé!' });

  templates.splice(index, 1);
  writeJson(templateFilePath, templates);
  res.status(200).json({ message: 'Xóa mẫu đặt vé thành công!' });
});

// ================== TEST SERVER ==================
app.get('/', (req, res) => {
  res.send(`✅ Server đang chạy ở http://localhost:${PORT}`);
});

app.listen(PORT, () => {
  console.log(`🔥 Server khởi chạy tại: http://localhost:${PORT}`);
});
