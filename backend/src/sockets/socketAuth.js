import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import WorkspaceUser from "../models/wsUserMap.js";

const workspaceRoom = (workspaceId) => `workspace:${workspaceId}`;

const initializeSockets = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));

    try {
      const user = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.userId = user.userId;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    socket.data.workspaceRooms = new Set();

    socket.on("workspace:join", async (workspaceId, acknowledge) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      if (!mongoose.isValidObjectId(workspaceId)) {
        return reply({ error: "Invalid workspace ID" });
      }

      try {
        for (const room of socket.data.workspaceRooms) {
          await socket.leave(room);
        }
        socket.data.workspaceRooms.clear();

        const membership = await WorkspaceUser.exists({
          userId: socket.data.userId,
          workspaceId,
        });
        if (!membership) return reply({ error: "Workspace access denied" });

        const room = workspaceRoom(workspaceId);
        await socket.join(room);
        socket.data.workspaceRooms.add(room);
        reply({ joined: true });
      } catch (error) {
        console.error("Unable to join workspace socket room:", error);
        reply({ error: "Unable to join workspace" });
      }
    });

    socket.on("workspace:leave", async (workspaceId) => {
      if (!mongoose.isValidObjectId(workspaceId)) return;
      const room = workspaceRoom(workspaceId);
      await socket.leave(room);
      socket.data.workspaceRooms.delete(room);
    });
  });
};

export default initializeSockets;