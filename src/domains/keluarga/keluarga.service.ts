import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  type MessageEvent,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, randomUUID } from 'node:crypto';
import { concat, map, Observable, of, Subject } from 'rxjs';
import { GEO_RANGE } from '../geospatial/geospatial.endpoints.js';
import type { GeohazardLocation } from '../geospatial/geospatial.types.js';
import { LocationService } from '../geospatial/location/location.service.js';
import type {
  CreateKeluargaGroupDto,
  GroupCheckinDto,
  JoinKeluargaGroupDto,
  KeluargaCheckinDto,
} from './keluarga.dto.js';
import {
  KELUARGA_REPOSITORY,
  type KeluargaRepository,
} from './keluarga.repository.js';
import type {
  KeluargaGroup,
  KeluargaGroupSummary,
  KeluargaGroupView,
  KeluargaHazardSummary,
  KeluargaMember,
  KeluargaMemberView,
  KeluargaSafetyStatus,
  KeluargaStreamPayload,
} from './keluarga.types.js';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const HAZARD_LOOKUP_TIMEOUT_MS = 2_500;
const STATUS_PRIORITY: Record<KeluargaSafetyStatus, number> = {
  BUTUH_BANTUAN: 0,
  EVAKUASI: 1,
  AMAN: 2,
  BELUM_LAPOR: 3,
};

@Injectable()
export class KeluargaService implements OnModuleDestroy {
  private readonly logger = new Logger(KeluargaService.name);
  private readonly streams = new Map<string, Subject<KeluargaStreamPayload>>();

  constructor(
    @Inject(KELUARGA_REPOSITORY) private readonly repo: KeluargaRepository,
    private readonly locationService: LocationService,
    private readonly config: ConfigService,
  ) {}

  async createGroup(dto: CreateKeluargaGroupDto, requestBaseUrl?: string) {
    const now = new Date().toISOString();
    const code = await this.generateUniqueGroupCode();
    const group: KeluargaGroup = {
      id: randomUUID(),
      code,
      name: dto.groupName,
      createdAt: now,
      updatedAt: now,
    };
    const creator: KeluargaMember = {
      id: randomUUID(),
      groupId: group.id,
      name: dto.creatorName,
      role: dto.role ?? 'Admin',
      status: 'BELUM_LAPOR',
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      note: null,
      hazardSummary: null,
      checkinToken: this.generateToken(),
      lastUpdatedAt: null,
      createdAt: now,
    };

    await this.repo.createGroupWithMember(group, creator);
    const view = await this.buildGroupView(group, requestBaseUrl);
    const memberView = view.members.find((m) => m.id === creator.id)!;
    return { ...view, member: memberView };
  }

  async joinGroup(
    code: string,
    dto: JoinKeluargaGroupDto,
    requestBaseUrl?: string,
  ) {
    const group = await this.requireGroupByCode(code);
    const existing = await this.repo.findMemberByNameInGroup(
      group.id,
      dto.name,
    );
    if (existing) {
      const view = await this.buildGroupView(group, requestBaseUrl);
      const memberView = view.members.find((m) => m.id === existing.id)!;
      return { ...view, member: memberView, existing: true };
    }

    const member: KeluargaMember = {
      id: randomUUID(),
      groupId: group.id,
      name: dto.name,
      role: dto.role ?? 'Anggota',
      status: 'BELUM_LAPOR',
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      note: null,
      hazardSummary: null,
      checkinToken: this.generateToken(),
      lastUpdatedAt: null,
      createdAt: new Date().toISOString(),
    };

    await this.repo.addMember(member);
    const view = await this.buildGroupView(group, requestBaseUrl);
    this.publish(group.code, 'member_joined', view);
    const memberView = view.members.find((m) => m.id === member.id)!;
    return { ...view, member: memberView, existing: false };
  }

  async getGroup(
    code: string,
    requestBaseUrl?: string,
  ): Promise<KeluargaGroupView> {
    const group = await this.requireGroupByCode(code);
    return this.buildGroupView(group, requestBaseUrl);
  }

  async subscribeToGroup(
    code: string,
    requestBaseUrl?: string,
  ): Promise<Observable<MessageEvent>> {
    const group = await this.requireGroupByCode(code);
    const snapshot = await this.buildGroupView(group, requestBaseUrl);
    const initial: KeluargaStreamPayload = {
      type: 'snapshot',
      timestamp: new Date().toISOString(),
      data: snapshot,
    };
    const subject = this.getOrCreateStream(group.code);
    return concat(of(initial), subject.asObservable()).pipe(
      map((payload): MessageEvent => ({ data: payload })),
    );
  }

  async checkinByToken(
    token: string,
    dto: KeluargaCheckinDto,
    requestBaseUrl?: string,
  ) {
    const member = await this.repo.findMemberByToken(token);
    if (!member) {
      throw new NotFoundException('Tautan check-in keluarga tidak ditemukan.');
    }
    const group = await this.repo.findGroupById(member.groupId);
    if (!group) {
      throw new NotFoundException('Grup keluarga tidak ditemukan.');
    }
    const updated = await this.applyCheckin(member, dto);
    const view = await this.buildGroupView(group, requestBaseUrl);
    this.publish(group.code, 'member_updated', view);
    return {
      member: this.toMemberView(updated, requestBaseUrl),
      group: view.group,
      summary: view.summary,
    };
  }

  async checkinByGroup(
    code: string,
    dto: GroupCheckinDto,
    requestBaseUrl?: string,
  ) {
    const group = await this.requireGroupByCode(code);
    let member: KeluargaMember | undefined;

    if (dto.memberId) {
      const found = await this.repo.findMemberById(dto.memberId);
      if (!found || found.groupId !== group.id) {
        throw new NotFoundException(
          'Anggota keluarga tidak ditemukan di grup ini.',
        );
      }
      member = found;
    } else if (dto.name) {
      member = await this.repo.findMemberByNameInGroup(group.id, dto.name);
      if (!member) {
        member = {
          id: randomUUID(),
          groupId: group.id,
          name: dto.name,
          role: dto.role ?? 'Anggota',
          status: 'BELUM_LAPOR',
          latitude: null,
          longitude: null,
          accuracyMeters: null,
          note: null,
          hazardSummary: null,
          checkinToken: this.generateToken(),
          lastUpdatedAt: null,
          createdAt: new Date().toISOString(),
        };
        await this.repo.addMember(member);
      }
    } else {
      throw new BadRequestException(
        'Pilih memberId atau isi name untuk melakukan check-in.',
      );
    }

    const updated = await this.applyCheckin(member, dto);
    const view = await this.buildGroupView(group, requestBaseUrl);
    this.publish(group.code, 'member_updated', view);
    return {
      member: this.toMemberView(updated, requestBaseUrl),
      group: view.group,
      summary: view.summary,
    };
  }

  async getCheckinPageContextByToken(token: string) {
    const member = await this.repo.findMemberByToken(token);
    if (!member) {
      throw new NotFoundException('Tautan check-in keluarga tidak ditemukan.');
    }
    const group = await this.repo.findGroupById(member.groupId);
    if (!group) {
      throw new NotFoundException('Grup keluarga tidak ditemukan.');
    }
    return { group, member };
  }

  async getCheckinPageContextByGroup(code: string) {
    const group = await this.requireGroupByCode(code);
    const members = await this.repo.listMembersByGroupId(group.id);
    return { group, members };
  }

  onModuleDestroy() {
    for (const subject of this.streams.values()) {
      subject.complete();
    }
    this.streams.clear();
  }

  // ------------------------------------------------------------------

  private async applyCheckin(
    member: KeluargaMember,
    dto: KeluargaCheckinDto,
  ): Promise<KeluargaMember> {
    const now = new Date().toISOString();
    const hasCoords =
      dto.latitude !== undefined && dto.longitude !== undefined;

    const latitude = hasCoords ? dto.latitude! : member.latitude;
    const longitude = hasCoords ? dto.longitude! : member.longitude;
    const accuracyMeters = hasCoords
      ? (dto.accuracyMeters ?? null)
      : member.accuracyMeters;

    const hazardSummary = hasCoords
      ? await this.lookupHazardBestEffort(dto.latitude!, dto.longitude!)
      : member.hazardSummary;

    const updated: KeluargaMember = {
      ...member,
      status: dto.status,
      latitude,
      longitude,
      accuracyMeters,
      note: dto.note !== undefined ? dto.note : member.note,
      hazardSummary,
      lastUpdatedAt: now,
    };

    await this.repo.updateMember(updated);
    return updated;
  }

  private async lookupHazardBestEffort(
    lat: number,
    lng: number,
  ): Promise<KeluargaHazardSummary | null> {
    if (
      lat < GEO_RANGE.lat.min ||
      lat > GEO_RANGE.lat.max ||
      lng < GEO_RANGE.lng.min ||
      lng > GEO_RANGE.lng.max
    ) {
      return null;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        this.locationService.myLocation({ lat, lng }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Hazard lookup timeout')),
            HAZARD_LOOKUP_TIMEOUT_MS,
          );
          timer.unref();
        }),
      ]);
      return this.summarizeLocation(result.data);
    } catch (err) {
      this.logger.debug(
        `Hazard lookup dilewati saat check-in: ${(err as Error).message}`,
      );
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private summarizeLocation(
    loc?: GeohazardLocation,
  ): KeluargaHazardSummary | null {
    if (!loc) return null;
    const zones: string[] = [];
    if (loc.volcano) {
      zones.push(`KRB Gunung Api (${loc.volcano.namobj})`);
    }
    if (loc.volcano_advisory) {
      zones.push(`Advisory Gunung Api (${loc.volcano_advisory.remark})`);
    }
    if (loc.ground_movement) {
      zones.push(`Gerakan Tanah (${loc.ground_movement.zona})`);
    }
    if (loc.earthquake) {
      zones.push(`KRB Gempa (${loc.earthquake.kelas})`);
    }
    if (loc.tsunami) {
      zones.push(`KRB Tsunami (${loc.tsunami.wilayah})`);
    }
    return {
      provinsi: loc.provinsi,
      kab_kota: loc.kab_kota,
      inHazardZone: zones.length > 0,
      zones,
    };
  }

  private async buildGroupView(
    group: KeluargaGroup,
    requestBaseUrl?: string,
  ): Promise<KeluargaGroupView> {
    const members = await this.repo.listMembersByGroupId(group.id);
    const sorted = [...members].sort((a, b) => {
      const pDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
      if (pDiff !== 0) return pDiff;
      const aTime = a.lastUpdatedAt ?? a.createdAt;
      const bTime = b.lastUpdatedAt ?? b.createdAt;
      return bTime.localeCompare(aTime);
    });

    const summary: KeluargaGroupSummary = {
      total: sorted.length,
      aman: sorted.filter((m) => m.status === 'AMAN').length,
      evakuasi: sorted.filter((m) => m.status === 'EVAKUASI').length,
      butuhBantuan: sorted.filter((m) => m.status === 'BUTUH_BANTUAN').length,
      belumLapor: sorted.filter((m) => m.status === 'BELUM_LAPOR').length,
    };

    const groupCheckinPath = `/keluarga/checkin/group/${group.code}`;
    return {
      group: {
        id: group.id,
        code: group.code,
        name: group.name,
        groupCheckinPath,
        groupCheckinUrl: this.toAbsoluteUrl(groupCheckinPath, requestBaseUrl),
        createdAt: group.createdAt,
        updatedAt: group.updatedAt,
      },
      summary,
      members: sorted.map((m) => this.toMemberView(m, requestBaseUrl)),
    };
  }

  private toMemberView(
    member: KeluargaMember,
    requestBaseUrl?: string,
  ): KeluargaMemberView {
    const checkinPath = `/keluarga/checkin/${member.checkinToken}`;
    return {
      id: member.id,
      name: member.name,
      role: member.role,
      status: member.status,
      latitude: member.latitude,
      longitude: member.longitude,
      accuracyMeters: member.accuracyMeters,
      note: member.note,
      hazardSummary: member.hazardSummary,
      checkinToken: member.checkinToken,
      checkinPath,
      checkinUrl: this.toAbsoluteUrl(checkinPath, requestBaseUrl),
      lastUpdatedAt: member.lastUpdatedAt,
      createdAt: member.createdAt,
    };
  }

  private toAbsoluteUrl(relativePath: string, requestBaseUrl?: string): string {
    const configured = this.config.get<string>('keluarga.publicBaseUrl');
    const base = configured || requestBaseUrl || '';
    return base ? `${base.replace(/\/+$/, '')}${relativePath}` : relativePath;
  }

  private async requireGroupByCode(code: string): Promise<KeluargaGroup> {
    const group = await this.repo.findGroupByCode(code);
    if (!group) {
      throw new NotFoundException(`Grup darurat ${code} tidak ditemukan.`);
    }
    return group;
  }

  private getOrCreateStream(code: string): Subject<KeluargaStreamPayload> {
    let stream = this.streams.get(code);
    if (!stream) {
      stream = new Subject<KeluargaStreamPayload>();
      this.streams.set(code, stream);
    }
    return stream;
  }

  private publish(
    code: string,
    type: KeluargaStreamPayload['type'],
    data: KeluargaGroupView,
  ) {
    const stream = this.streams.get(code);
    if (!stream) return;
    stream.next({
      type,
      timestamp: new Date().toISOString(),
      data,
    });
  }

  private async generateUniqueGroupCode(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt++) {
      const bytes = randomBytes(6);
      let suffix = '';
      for (const b of bytes) {
        suffix += CODE_ALPHABET[b % CODE_ALPHABET.length];
      }
      const code = `KEL-${suffix}`;
      if (!(await this.repo.findGroupByCode(code))) return code;
    }
    return `KEL-${randomUUID().slice(0, 8).toUpperCase()}`;
  }

  private generateToken(): string {
    return randomBytes(18).toString('base64url');
  }
}
