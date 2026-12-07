import mongoose from "mongoose";

const wsUserMapSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role:{
        type:String,
        enum:["Admin","Member"],
        default:"Member"
    }
  },
  { timestamps: true }
);

const Workspace = mongoose.model("Workspace", wsUserMapSchema, "workspaces");

export default Workspace;