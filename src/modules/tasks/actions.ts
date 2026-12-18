"use server";

import { requireUser } from "@/modules/auth/session";
import { runMutation } from "@/shared/action";
import { createSupabase } from "@/shared/supabase";
import { completeTask, deleteTask, saveTask } from "./application/task-use-cases";
import type { TaskDraft } from "./domain/task";
import { supabaseTaskRepository } from "./infrastructure/supabase-task-repository";

async function tasks() {
  await requireUser();
  return supabaseTaskRepository(await createSupabase());
}

export async function saveTaskAction(id: string | null, draft: TaskDraft) {
  const repo = await tasks();
  return runMutation(() => saveTask(repo, id, draft));
}

export async function completeTaskAction(id: string, completed: boolean) {
  const repo = await tasks();
  return runMutation(() => completeTask(repo, id, completed));
}

export async function deleteTaskAction(id: string) {
  const repo = await tasks();
  return runMutation(() => deleteTask(repo, id));
}
