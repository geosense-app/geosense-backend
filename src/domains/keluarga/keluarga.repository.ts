import type { KeluargaGroup, KeluargaMember } from './keluarga.types.js';

export const KELUARGA_REPOSITORY = Symbol('KELUARGA_REPOSITORY');

export interface KeluargaRepository {
  findGroupByCode(code: string): Promise<KeluargaGroup | undefined>;
  findGroupById(id: string): Promise<KeluargaGroup | undefined>;
  createGroupWithMember(
    group: KeluargaGroup,
    creator: KeluargaMember,
  ): Promise<void>;
  addMember(member: KeluargaMember): Promise<void>;
  listMembersByGroupId(groupId: string): Promise<KeluargaMember[]>;
  findMemberByToken(token: string): Promise<KeluargaMember | undefined>;
  findMemberById(id: string): Promise<KeluargaMember | undefined>;
  findMemberByNameInGroup(
    groupId: string,
    name: string,
  ): Promise<KeluargaMember | undefined>;
  updateMember(member: KeluargaMember): Promise<void>;
}
