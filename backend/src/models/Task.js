import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: {
     type: String,
     required: true,
     trim: true,
     minlength: 3,
     maxlength: 120,
  },
  owner: {
     type: String,
     required: true,
     trim: true,
  },
  taskVisibility: {
     type: String,
     enum: ["private", "public"],
     default: "private",
  },
  status: {
     type: String,
     enum: ["To do", "In progress", "Done"],
     default: "To do",
  },
  description: {
     type: String,
     default: "",
  },
  image: {
     url: { type: String, default: "" },
     publicId: { type: String, default: "" },
  },
  userId: {
     type: mongoose.Schema.Types.ObjectId,
     ref: "User",
     required: true,
  },
  workspaceId: {
     type: mongoose.Schema.Types.ObjectId,
     ref: "Workspace",
     required: false,
  },
}, { timestamps: true });

const Task = mongoose.model("Task", taskSchema, "tasks");
export default Task;
