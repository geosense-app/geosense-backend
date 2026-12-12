import {
  Body,
  Controller,
  Get,
  Header,
  type MessageEvent,
  Param,
  Post,
  Req,
  Sse,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Observable } from 'rxjs';
import { renderCheckinPage } from './keluarga-checkin-page.js';
import {
  CheckinTokenParamDto,
  CreateKeluargaGroupDto,
  GroupCheckinDto,
  GroupCodeParamDto,
  JoinKeluargaGroupDto,
  KeluargaCheckinDto,
} from './keluarga.dto.js';
import { KeluargaService } from './keluarga.service.js';

function resolveRequestBaseUrl(req: Request): string {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto =
    typeof forwardedProto === 'string'
      ? forwardedProto.split(',')[0].trim()
      : req.protocol;
  const host = req.get('host');
  return host ? `${proto}://${host}` : '';
}

@Controller('keluarga')
export class KeluargaController {
  constructor(private readonly keluargaService: KeluargaService) {}

  @Post('groups')
  createGroup(@Body() dto: CreateKeluargaGroupDto, @Req() req: Request) {
    return this.keluargaService.createGroup(dto, resolveRequestBaseUrl(req));
  }

  @Post('groups/:code/members')
  addMember(
    @Param() p: GroupCodeParamDto,
    @Body() dto: JoinKeluargaGroupDto,
    @Req() req: Request,
  ) {
    return this.keluargaService.joinGroup(
      p.code,
      dto,
      resolveRequestBaseUrl(req),
    );
  }

  @Post('groups/:code/join')
  joinGroup(
    @Param() p: GroupCodeParamDto,
    @Body() dto: JoinKeluargaGroupDto,
    @Req() req: Request,
  ) {
    return this.keluargaService.joinGroup(
      p.code,
      dto,
      resolveRequestBaseUrl(req),
    );
  }

  @Get('groups/:code')
  getGroup(@Param() p: GroupCodeParamDto, @Req() req: Request) {
    return this.keluargaService.getGroup(p.code, resolveRequestBaseUrl(req));
  }

  @Sse('groups/:code/stream')
  streamGroup(
    @Param() p: GroupCodeParamDto,
    @Req() req: Request,
  ): Promise<Observable<MessageEvent>> {
    return this.keluargaService.subscribeToGroup(
      p.code,
      resolveRequestBaseUrl(req),
    );
  }

  @Post('groups/:code/checkin')
  checkinByGroup(
    @Param() p: GroupCodeParamDto,
    @Body() dto: GroupCheckinDto,
    @Req() req: Request,
  ) {
    return this.keluargaService.checkinByGroup(
      p.code,
      dto,
      resolveRequestBaseUrl(req),
    );
  }

  @Post('checkin/:token')
  checkinByToken(
    @Param() p: CheckinTokenParamDto,
    @Body() dto: KeluargaCheckinDto,
    @Req() req: Request,
  ) {
    return this.keluargaService.checkinByToken(
      p.token,
      dto,
      resolveRequestBaseUrl(req),
    );
  }

  @Post('members/:token/checkin')
  checkinByMemberToken(
    @Param() p: CheckinTokenParamDto,
    @Body() dto: KeluargaCheckinDto,
    @Req() req: Request,
  ) {
    return this.keluargaService.checkinByToken(
      p.token,
      dto,
      resolveRequestBaseUrl(req),
    );
  }

  /** Halaman web check-in grup (tanpa perlu install aplikasi). */
  @Get('checkin/group/:code')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  async groupCheckinPage(@Param() p: GroupCodeParamDto) {
    const { group, members } =
      await this.keluargaService.getCheckinPageContextByGroup(p.code);
    return renderCheckinPage({
      mode: 'group',
      group,
      members,
      submitUrl: `/keluarga/groups/${encodeURIComponent(group.code)}/checkin`,
    });
  }

  /** Halaman web check-in personal per anggota (tanpa perlu install aplikasi). */
  @Get('checkin/:token')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  async memberCheckinPage(@Param() p: CheckinTokenParamDto) {
    const { group, member } =
      await this.keluargaService.getCheckinPageContextByToken(p.token);
    return renderCheckinPage({
      mode: 'member',
      group,
      member,
      submitUrl: `/keluarga/checkin/${encodeURIComponent(member.checkinToken)}`,
    });
  }
}
