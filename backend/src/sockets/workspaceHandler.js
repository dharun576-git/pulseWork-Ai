import mongoose from "mongoose";
import Map from "../models/wsUserMap.js";

const workspaceHandler = (io) => {
  const roomName = (workspaceId) => `workspace:${workspaceId}`;

  const joinRoom = async (userId, workspaceId) => {
    const membership = await Map.exists({ userId, workspaceId });
    if (!membership) {
      throw new Error("User is not a member of this workspace");
    }
    await io.in(`user_${userId}`).socketsJoin(roomName(workspaceId));
  };

  const leaveRoom = async (userId, workspaceId) => {
    await io.in(`user_${userId}`).socketsLeave(roomName(workspaceId));
  };

  const broadCastEvent = (workspaceId, eventType, metaData) => {
    io.to(roomName(workspaceId)).emit(eventType, metaData);
  };

  io.on("connection", (socket) => {
    socket.on("workspace:join", async (workspaceId, acknowledge) => {
      if (!mongoose.isValidObjectId(workspaceId)) {
        if (typeof acknowledge === "function") acknowledge({ error: "Invalid workspace ID" });
        return;
      }

      try {
        const membership = await Map.exists({
          userId: socket.data.user.userId,
          workspaceId,
        });
        if (!membership) {
          if (typeof acknowledge === "function") acknowledge({ error: "Workspace access denied" });
          return;
        }

        await socket.join(roomName(workspaceId));
        if (typeof acknowledge === "function") acknowledge({ success: true });
      } catch (error) {
        console.error("Unable to join workspace socket room:", error);
        if (typeof acknowledge === "function") acknowledge({ error: "Unable to join workspace" });
      }
    });

    socket.on("workspace:leave", async (workspaceId, acknowledge) => {
      if (!mongoose.isValidObjectId(workspaceId)) {
        if (typeof acknowledge === "function") acknowledge({ error: "Invalid workspace ID" });
        return;
      }

      try {
        await socket.leave(roomName(workspaceId));
        if (typeof acknowledge === "function") acknowledge({ success: true });
      } catch (error) {
        console.error("Unable to leave workspace socket room:", error);
        if (typeof acknowledge === "function") acknowledge({ error: "Unable to leave workspace" });
      }
    });
  });

  return {
    joinRoom,
    leaveRoom,
    broadCastEvent,
  };
};

export default workspaceHandler;