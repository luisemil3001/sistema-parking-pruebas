import express from 'express';
import mysql from 'mysql';
import cors from 'cors';
import bodyParser from 'body-parser';

const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// --- CONEXIÓN CORREGIDA CON EL NOMBRE DE TU BASE DE DATOS ---
// --- CONEXIÓN CORREGIDA ---
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'password', // <--- Aplicada tu contraseña "password"
  database: 'parking_pro_2026',
  waitForConnections: true,
  connectionLimit: 10
});

// 1. RUTA DE LOGIN
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const sql = "SELECT id, name, role FROM users WHERE username = ? AND password = ?";
  db.query(sql, [username, password], (err, result) => {
    if (err) {
      console.error("Error en DB:", err.sqlMessage);
      return res.status(500).json({ error: err.sqlMessage });
    }
    if (result.length > 0) {
      res.send(result[0]);
    } else {
      res.status(401).json({ message: "Usuario o clave incorrectos" });
    }
  });
});

// 2. OBTENER CONFIGURACIÓN
app.get('/api/settings', (req, res) => {
  db.query("SELECT * FROM settings LIMIT 1", (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result[0] || { max_minutes: 15, price_base: 20, extra_minutes: 5, extra_price: 10, total_spots: 50 });
  });
});

// 3. ACTUALIZAR CONFIGURACIÓN
app.put('/api/settings', (req, res) => {
  const { max_minutes, price_base, extra_minutes, extra_price, total_spots } = req.body;
  const sql = "UPDATE settings SET max_minutes = ?, price_base = ?, extra_minutes = ?, extra_price = ?, total_spots = ? WHERE id = 1";
  db.query(sql, [max_minutes, price_base, extra_minutes, extra_price, total_spots], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send({ message: "OK" });
  });
});

// 4. REGISTRAR ENTRADA
app.post('/api/entry', (req, res) => {
  const { plate, driverName, driverId, driverPhone, spotNumber, entryTimestamp, entryTime, shiftId } = req.body;
  const sql = "INSERT INTO active_vehicles (plate, driver_name, driver_id, driver_phone, spot_number, entry_timestamp, entry_time, shift_id) VALUES (?,?,?,?,?,?,?,?)";
  db.query(sql, [plate, driverName, driverId, driverPhone, spotNumber, entryTimestamp, entryTime, shiftId], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send({ id: result.insertId });
  });
});

// 5. VEHÍCULOS ACTIVOS
app.get('/api/active', (req, res) => {
  db.query("SELECT * FROM active_vehicles", (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
});

// 6. REGISTRAR SALIDA
app.put('/api/exit/:id', (req, res) => {
  const vehicleId = req.params.id;
  const { totalPaid, duration, exitTime, exitDate, ticketNumber, userId, shiftId } = req.body;

  db.query("SELECT * FROM active_vehicles WHERE id = ?", [vehicleId], (err, vehicle) => {
    if (err || vehicle.length === 0) return res.status(500).send("No encontrado");

    const v = vehicle[0];
    const sqlHistory = "INSERT INTO history (plate, entry_time, exit_time, exit_date, total_paid, duration, ticket_number, user_id, shift_id) VALUES (?,?,?,?,?,?,?,?,?)";
    
    db.query(sqlHistory, [v.plate, v.entry_time, exitTime, exitDate, totalPaid, duration, ticketNumber, userId, shiftId], (err) => {
      if (err) return res.status(500).send(err);
      db.query("DELETE FROM active_vehicles WHERE id = ?", [vehicleId], (err) => {
        if (err) return res.status(500).send(err);
        res.send({ message: "Salida procesada" });
      });
    });
  });
});

// 7. GESTIÓN DE TURNOS
app.post('/api/shifts/open', (req, res) => {
  const { userId, initialCash } = req.body;
  const sql = "INSERT INTO shifts (user_id, initial_cash, start_time, status) VALUES (?, ?, NOW(), 'open')";
  db.query(sql, [userId, initialCash], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send({ id: result.insertId });
  });
});

app.get('/api/shifts/active/:userId', (req, res) => {
  const sql = "SELECT * FROM shifts WHERE user_id = ? AND status = 'open' ORDER BY id DESC LIMIT 1";
  db.query(sql, [req.params.userId], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result[0] || null);
  });
});

app.get('/api/history/:shiftId', (req, res) => {
  db.query("SELECT * FROM history WHERE shift_id = ?", [req.params.shiftId], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
});

app.listen(5000, () => {
  console.log("✅ Servidor activo con la base de datos: parking_pro_2026");
});