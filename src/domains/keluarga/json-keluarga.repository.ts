import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { KeluargaRepository } from './keluarga.repository.js';
import type {
  KeluargaGroup,
  KeluargaMember,
  KeluargaStoreData,
} from './keluarga.types.js';

/**
 * Implementasi penyimpanan lokal berbasis file JSON (atomic write).
 * Mudah diganti ke PostgreSQL/Supabase tanpa mengubah service atau controller.
 */
@Injectable()
export class JsonKeluargaRepository implements KeluargaRepository, OnModuleInit {
  private readonly logger = new Logger(JsonKeluargaRepository.name);
  private data: KeluargaStoreData = { groups: [], members: [] };
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    await this.loadFromDisk();
  }

  async findGroupByCode(code: string): Promise<KeluargaGroup | undefined> {
    const normalized = code.trim().toUpperCase();
    return this.data.groups.find((g) => g.code === normalized);
  }

  async findGroupById(id: string): Promise<KeluargaGroup | undefined> {
    return this.data.groups.find((g) => g.id === id);
  }

  async createGroupWithMember(
    group: KeluargaGroup,
    creator: KeluargaMember,
  ): Promise<void> {
    this.data.groups.push(group);
    this.data.members.push(creator);
    await this.persist();
  }

  async addMember(member: KeluargaMember): Promise<void> {
    this.data.members.push(member);
    const group = this.data.groups.find((g) => g.id === member.groupId);
    if (group) group.updatedAt = member.createdAt;
    await this.persist();
  }

  async listMembersByGroupId(groupId: string): Promise<KeluargaMember[]> {
    return this.data.members
      .filter((m) => m.groupId === groupId)
      .map((m) => ({ ...m }));
  }

  async findMemberByToken(token: string): Promise<KeluargaMember | undefined> {
    const member = this.data.members.find((m) => m.checkinToken === token);
    return member ? { ...member } : undefined;
  }

  async findMemberById(id: string): Promise<KeluargaMember | undefined> {
    const member = this.data.members.find((m) => m.id === id);
    return member ? { ...member } : undefined;
  }

  async findMemberByNameInGroup(
    groupId: string,
    name: string,
  ): Promise<KeluargaMember | undefined> {
    const normalized = name.trim().toLowerCase();
    const member = this.data.members.find(
      (m) => m.groupId === groupId && m.name.trim().toLowerCase() === normalized,
    );
    return member ? { ...member } : undefined;
  }

  async updateMember(updated: KeluargaMember): Promise<void> {
    const idx = this.data.members.findIndex((m) => m.id === updated.id);
    if (idx >= 0) {
      this.data.members[idx] = { ...updated };
    }
    const group = this.data.groups.find((g) => g.id === updated.groupId);
    if (group && updated.lastUpdatedAt) {
      group.updatedAt = updated.lastUpdatedAt;
    }
    await this.persist();
  }

  private dataFile(): string {
    return path.resolve(
      this.config.get<string>('keluarga.dataFile') ?? '.data/keluarga.json',
    );
  }

  private async loadFromDisk() {
    const file = this.dataFile();
    try {
      const raw = await fs.readFile(file, 'utf8');
      const parsed = JSON.parse(raw) as Partial<KeluargaStoreData>;
      if (Array.isArray(parsed.groups) && Array.isArray(parsed.members)) {
        this.data = { groups: parsed.groups, members: parsed.members };
        this.logger.log(
          `Memuat ${this.data.groups.length} grup & ${this.data.members.length} anggota keluarga dari disk.`,
        );
      }
    } catch {
      /* file belum ada saat pertama kali dijalankan */
    }
  }

  private persist(): Promise<void> {
    const snapshot = JSON.stringify(this.data, null, 2);
    const task = this.writeQueue.then(async () => {
      const file = this.dataFile();
      const dir = path.dirname(file);
      const tmp = `${file}.tmp`;
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(tmp, snapshot, 'utf8');
      await fs.rename(tmp, file);
    });
    this.writeQueue = task.catch((err) => {
      this.logger.error(
        `Gagal menyimpan data keluarga: ${(err as Error).message}`,
      );
    });
    return task;
  }
}
