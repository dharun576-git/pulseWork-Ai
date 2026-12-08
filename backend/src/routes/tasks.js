import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import WorkspaceUser from "../models/wsUserMap.js";
import cloudinary from "../config/cloudinary.js";

const router = Router();

const canAccessTask = async (task, userId) => {
  if (!task) return false;
  if (String(task.userId) === String(userId)) return true;
  if (!task.workspaceId) return false;
  return Boolean(await WorkspaceUser.exists({
    userId,
    workspaceId: task.workspaceId,
  }));
};

const emitWorkspaceTask = (req, action, task) => {
  if (task.workspaceId) {
    req.app.get("io").to(`workspace:${task.workspaceId}`).emit("workspace:task", {
      action,
      task,
      taskId: task._id,
    });
  }
};

router.get("/", async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (workspaceId) {
      if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace ID" });
      }
      const membership = await WorkspaceUser.exists({
        userId: req.user.userId,
        workspaceId,
      });
      if (!membership) return res.status(403).json({ message: "Workspace access denied" });
      const tasks = await Task.find({ workspaceId }).sort({ createdAt: -1 });
      return res.json(tasks);
    }

    const tasks = await Task.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  const { title, description = "", status = "To do", owner, image } = req.body;
  if (!title || !owner) {
    return res.status(400).json({ message: "Title and owner are required" });
  }
  try {
    const task = await Task.create({
      title,
      description,
      owner,
      status,
      image,
      userId: req.user.userId,
    });
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post("/wsTask", async (req, res) => {
  const {
    title,
    description = "",
    status = "To do",
    owner,
    workspaceId,
    image,
  } = req.body;
  if (!title || !owner || !workspaceId) {
    return res.status(400).json({ message: "Title, owner, and workspace are required" });
  }
  if (!mongoose.isValidObjectId(workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID" });
  }

  try {
    const membership = await WorkspaceUser.exists({
      userId: req.user.userId,
      workspaceId,
    });
    if (!membership) return res.status(403).json({ message: "Workspace access denied" });

    const task = await Task.create({
      title,
      description,
      owner,
      status,
      workspaceId,
      taskVisibility: "public",
      image,
      userId: req.user.userId,
    });
    emitWorkspaceTask(req, "created", task);
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!(await canAccessTask(task, req.user.userId))) {
      return res.status(403).json({ message: "Task access denied" });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }
    const task = await Task.findById(req.params.id);
    if (!(await canAccessTask(task, req.user.userId))) {
      return res.status(task ? 403 : 404).json({ message: task ? "Task access denied" : "Task not found" });
    }

    const updates = {};
    for (const field of ["title", "description", "status", "owner", "image"]) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    const updatedTask = await Task.findByIdAndUpdate(
      task._id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (task.image?.publicId && task.image.publicId !== updatedTask.image?.publicId) {
      cloudinary.uploader.destroy(task.image.publicId).catch((error) => {
        console.error("Unable to remove replaced task image:", error);
      });
    }
    emitWorkspaceTask(req, "updated", updatedTask);
    res.json({ message: "Task updated successfully", task: updatedTask });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }
    const task = await Task.findById(req.params.id);
    if (!(await canAccessTask(task, req.user.userId))) {
      return res.status(task ? 403 : 404).json({ message: task ? "Task access denied" : "Task not found" });
    }
    await Task.deleteOne({ _id: task._id });
    if (task.image?.publicId) {
      cloudinary.uploader.destroy(task.image.publicId).catch((error) => {
        console.error("Unable to remove task image:", error);
      });
    }
    emitWorkspaceTask(req, "deleted", task);
    res.json({ message: "Deleted successfully", task });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;






























