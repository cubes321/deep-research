import type { ResearchSession, ResearchConfig, UploadedFile } from '@deep-research/shared';

const BASE = '/api';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  async getModels(): Promise<{ id: string; name: string }[]> {
    const data = await fetchJson<{ models: { id: string; name: string }[] }>(`${BASE}/models`);
    return data.models;
  },

  async createResearch(query: string, model: string, config?: Partial<ResearchConfig>): Promise<ResearchSession> {
    const data = await fetchJson<{ session: ResearchSession }>(`${BASE}/research`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, model, config }),
    });
    return data.session;
  },

  async listResearch(page = 1, limit = 50): Promise<{ sessions: ResearchSession[]; total: number }> {
    return fetchJson(`${BASE}/research?page=${page}&limit=${limit}`);
  },

  async getResearch(id: string): Promise<ResearchSession> {
    const data = await fetchJson<{ session: ResearchSession }>(`${BASE}/research/${id}`);
    return data.session;
  },

  async deleteResearch(id: string): Promise<void> {
    await fetchJson(`${BASE}/research/${id}`, { method: 'DELETE' });
  },

  async uploadFiles(files: FileList): Promise<UploadedFile[]> {
    const form = new FormData();
    for (const file of files) {
      form.append('files', file);
    }
    const data = await fetchJson<{ files: UploadedFile[] }>(`${BASE}/upload`, {
      method: 'POST',
      body: form,
    });
    return data.files;
  },

  async getSettings(): Promise<Record<string, string>> {
    const data = await fetchJson<{ settings: Record<string, string> }>(`${BASE}/settings`);
    return data.settings;
  },

  async updateSettings(settings: Record<string, string>): Promise<Record<string, string>> {
    const data = await fetchJson<{ settings: Record<string, string> }>(`${BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    return data.settings;
  },

  async exportResearch(id: string, format: 'pdf' | 'html' | 'docx'): Promise<Blob> {
    const response = await fetch(`${BASE}/research/${id}/export?format=${format}`);
    if (!response.ok) {
      const body = await response.text();
      throw new Error(body || `HTTP ${response.status}`);
    }
    return response.blob();
  },
};
