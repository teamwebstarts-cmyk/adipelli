import { apiWithAuth } from "./utils";
import type { ITask } from "@adipeli/shared-types/src/task";

class TaskService {
  private readonly mountPath = "/tasks";

  async find(query: Record<string, string> = {}): Promise<ITask[]> {
    const q = new URLSearchParams(query).toString();
    const url = q ? `${this.mountPath}?${q}` : this.mountPath;
    return apiWithAuth.get(url);
  }

  async getById(id: string): Promise<ITask> {
    return apiWithAuth.get(`${this.mountPath}/${id}`);
  }

  async create(data: Partial<ITask>): Promise<ITask> {
    return apiWithAuth.post(this.mountPath, data);
  }

  async update(id: string, data: Partial<ITask>): Promise<ITask> {
    return apiWithAuth.put(`${this.mountPath}/${id}`, data);
  }

  async delete(id: string): Promise<{ ok: boolean }> {
    const res = await apiWithAuth.delete(`${this.mountPath}/${id}`);
    return res as unknown as { ok: boolean };
  }
}

export const taskService = new TaskService();
