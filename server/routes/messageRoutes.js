import express from "express";
import {
	createMessage,
	listMessages,
	listRecipients,
	markRead,
} from "../controllers/messageController.js";
import requireActor from "../middleware/messageAuth.js";
import { submitLimiter } from "../middleware/rateLimit.js";

const messageRouter = express.Router();

// Both portals share this router; x-portal-role picks the right demo session,
// but every route still requires a server-issued token.
messageRouter.use(requireActor);

messageRouter.get("/recipients", listRecipients);
messageRouter.get("/", listMessages);
messageRouter.post("/", submitLimiter, createMessage);
messageRouter.patch("/:id/read", markRead);

export default messageRouter;
