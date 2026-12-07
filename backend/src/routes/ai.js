import { Router } from "express"
import { analyzeContent } from "../ai/gemini-text.js";
import Task from "../models/Task.js";
import mongoose from "mongoose";


const router= Router()

router.post("/analyse",async(req,res)=>{
    const content=req.body?.content;
    if(typeof content !== "string" || content.trim()===""){
        return res.status(400).json({message:"Content is required"})
    }
    try {
        const prompt=`Summarize the following comment clearly and concisely:\n\n${content}`;
        const result=await analyzeContent(prompt);
        if(typeof result !== "string" || result.trim()===""){
            return res.status(502).json({message:"The AI returned an empty summary. Please try again."});
        }
        res.json({message: "Analysis complete", result});
    } catch (error) {
        console.error("AI comment analysis failed:", error.message);
        res.status(502).json({message:"Unable to analyze the comment right now. Please try again."});
    }

})

router.post("/analyse/:taskId",async(req,res)=>{
const { taskId } = req.params;
if (!mongoose.isValidObjectId(taskId)) {
    return res.status(400).json({ message: "Invalid task ID." });
}

try {
    const task = await Task.findOne({ _id: taskId, userId: req.user.userId });
    if (!task) {
        return res.status(404).json({ message: "Task not found." });
    }
    if (!task.description?.trim()) {
        return res.status(400).json({ message: "The task has no description to analyze." });
    }

    const prompt=`Summarize the following task description clearly and concisely:\n\n${task.description}`;
    const result = await analyzeContent(prompt);
    if (typeof result !== "string" || result.trim() === "") {
        return res.status(502).json({ message: "The AI returned an empty summary. Please try again." });
    }
    return res.json({ message: "Analysis complete", result });
} catch (error) {
    console.error("AI task description analysis failed:", error.message);
    return res.status(502).json({ message: "Unable to analyze the task description right now. Please try again." });
}
});

export default router;