import mongoose from "mongoose";
import ChatSession from "../model/chat.model.js";
import Book from "../model/book.model.js";
import Order from "../model/order.model.js";
import { geminiModel, buildBookstoreContextPrompt } from "../config/gemini.js";

export const startChatSession = async (req, res) => {
    try {
        const userId = req.user.id;
        const newSession = await ChatSession.create({
            userId,
            messages: []
        });

        res.status(201).json({
            success: true,
            session: newSession
        });
    } catch (error) {
        console.error("Start chat session error:", error);
        res.status(500).json({
            success: false,
            message: "Error starting chat session"
        });
    }
};

export const sendMessage = async (req, res) => {
    try {
        const { sessionId, content } = req.body;
        const userId = req.user.id;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Valid sessionId is required"
            });
        }

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message content is required"
            });
        }

        const sanitizedContent = content.trim();
        if (sanitizedContent.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Messages must be 2,000 characters or fewer."
            });
        }
        const session = await ChatSession.findOne({ _id: sessionId, userId });
        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Chat session not found"
            });
        }

        if (!session.active) {
            return res.status(400).json({
                success: false,
                message: "This chat session has ended. Please start a new chat."
            });
        }

        const priorHistory = session.messages.slice(-10);

        const [catalogBooks, userOrders] = await Promise.all([
            Book.find().select("name author title category price stock").limit(25).lean(),
            Order.find({ user: userId })
                .sort({ createdAt: -1 })
                .limit(5)
                .select("status totalAmount books createdAt")
                .populate("books.book", "name")
                .lean(),
        ]);

        // Add user message
        session.messages.push({
            content: sanitizedContent,
            sender: 'user',
            userId
        });

        // Generate AI response grounded in live catalog, orders, and session history
        const prompt = buildBookstoreContextPrompt({
            userMessage: sanitizedContent,
            history: priorHistory,
            catalogBooks,
            userOrders,
        });
        const result = await geminiModel.generateContent(prompt);
        const response = await result.response;
        const aiResponse = response.text().trim();
        if (!aiResponse) {
            throw new Error("Gemini returned an empty response");
        }

        // Add AI response to session
        session.messages.push({
            content: aiResponse,
            sender: 'bot',
            userId
        });

        session.lastActivity = new Date();
        await session.save();

        res.status(200).json({
            success: true,
            message: aiResponse,
            session
        });
    } catch (error) {
        if (error.status === 429) {
            console.warn("Gemini quota or rate limit exceeded; check the configured model and API quota.");
            return res.status(429).json({
                success: false,
                message: "The reading assistant is temporarily unavailable because its usage limit was reached. Please try again later."
            });
        }
        console.error("Send message error:", error);
        res.status(500).json({
            success: false,
            message: "Error processing message"
        });
    }
};

export const getChatHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const sessions = await ChatSession.find({ userId })
            .sort({ lastActivity: -1 })
            .limit(15);

        res.status(200).json({
            success: true,
            sessions
        });
    } catch (error) {
        console.error("Get chat history error:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching chat history"
        });
    }
};

export const endChatSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.user.id;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sessionId"
            });
        }

        const session = await ChatSession.findOneAndUpdate(
            { _id: sessionId, userId },
            { active: false },
            { new: true }
        );

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Chat session not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Chat session ended",
            session
        });
    } catch (error) {
        console.error("End chat session error:", error);
        res.status(500).json({
            success: false,
            message: "Error ending chat session"
        });
    }
};
