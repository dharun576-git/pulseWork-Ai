import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import uploadRouter from "./routes/uploads.js";
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/ai.js";
import http from "http";
import { Server } from "socket.io";
import WorkSpace from "./routes/workSpace.js";
import initializeSockets from "./sockets/socketAuth.js";


const app = express();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    methods: ["GET", "POST"],
  },
});
initializeSockets(io);
app.set("io", io);

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/ai", requireAuth,aiRouter);

app.use((req, res, next) => {
  console.log("Received request:", req.method, req.path);
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ application: "PulseWorks AI", status: "running", database: mongoose.connection.name });
});

app.use("/api/tasks",requireAuth, taskRouter);
app.use("/api/workspace", requireAuth, WorkSpace);
app.use("/api/users", userRouter);
app.use("/api/auth", authRouter);
app.use("/api/uploads", requireAuth, uploadRouter);

app.get("/", (req, res) => {
  res.json({ name: "PulseWorks AI API", status: "running" });
});

mongoose.connect(process.env.MONGO_URL)
  .then(() => {
    console.log(`MongoDB connected to database: ${mongoose.connection.name}`);
    server.listen(PORT, () => console.log(`server running at http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });


