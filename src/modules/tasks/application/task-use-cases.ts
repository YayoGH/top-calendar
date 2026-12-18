import { z } from "zod";
import { taskDraftSchema, type Task, type TaskDraft } from "../domain/task";

export interface TaskRepository {
  /** Every pending task, plus the most recently completed ones. */
  list(): Promise<Task[]>;
  create(draft: TaskDraft): Promise<void>;
  update(id: string, draft: TaskDraft): Promise<void>;
  setCompleted(id: string, completed: boolean): Promise<void>;
  delete(id: string): Promise<void>;
}

const idSchema = z.uuid();

export async function saveTask(repo: TaskRepository, id: string | null, input: unknown) {
  const draft = taskDraftSchema.parse(input);
  if (id === null) await repo.create(draft);
  else await repo.update(idSchema.parse(id), draft);
}

export async function completeTask(repo: TaskRepository, id: string, completed: unknown) {
  await repo.setCompleted(idSchema.parse(id), z.boolean().parse(completed));
}

export async function deleteTask(repo: TaskRepository, id: string) {
  await repo.delete(idSchema.parse(id));
}
