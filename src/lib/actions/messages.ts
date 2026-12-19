"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import {
  announcementAudienceSchema,
  announcementSchema,
  getString,
  messageSchema,
} from "../validation";
import { actionError, actionRole, actionSuccess, validationError } from "./helpers";

export async function sendMessageAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await actionRole();
    const parsed = messageSchema.safeParse({
      recipientId: getString(formData, "recipientId"),
      subject: getString(formData, "subject"),
      body: getString(formData, "body"),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    const result = await repo.sendMessage(parsed.data);
    return actionSuccess("Message sent.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function markMessageReadAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole();
    if (!id) return { ok: false, error: "Message not found." };
    const repo = getRepo(session);
    await repo.markMessageRead(id);
    return actionSuccess("Message marked as read.");
  } catch (error) {
    return actionError(error);
  }
}

export async function createAnnouncementAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await actionRole("admin", "teacher");
    const parsed = announcementSchema.safeParse({
      title: getString(formData, "title"),
      body: getString(formData, "body"),
      priority: getString(formData, "priority") || "normal",
      pinned: formData.get("pinned") === "on" || formData.get("pinned") === "true",
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const audienceRaw = formData
      .getAll("audience")
      .filter((value): value is string => typeof value === "string" && value.length > 0);
    const audienceParsed = announcementAudienceSchema.safeParse(audienceRaw);
    if (!audienceParsed.success) {
      return { ok: false, error: "Choose at least one audience.", fieldErrors: { audience: ["Choose at least one audience."] } };
    }
    const repo = getRepo(session);
    const result = await repo.createAnnouncement({
      title: parsed.data.title,
      body: parsed.data.body,
      priority: parsed.data.priority,
      pinned: parsed.data.pinned,
      audience: audienceParsed.data,
    });
    return actionSuccess("Announcement posted.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin", "teacher");
    const repo = getRepo(session);
    await repo.deleteAnnouncement(id);
    return actionSuccess("Announcement removed.");
  } catch (error) {
    return actionError(error);
  }
}
