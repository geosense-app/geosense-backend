import { Module } from '@nestjs/common';
import { GeospatialModule } from '../geospatial/geospatial.module.js';
import { JsonKeluargaRepository } from './json-keluarga.repository.js';
import { KeluargaController } from './keluarga.controller.js';
import { KELUARGA_REPOSITORY } from './keluarga.repository.js';
import { KeluargaService } from './keluarga.service.js';

@Module({
  imports: [GeospatialModule],
  controllers: [KeluargaController],
  providers: [
    KeluargaService,
    {
      provide: KELUARGA_REPOSITORY,
      useClass: JsonKeluargaRepository,
    },
  ],
  exports: [KeluargaService],
})
export class KeluargaModule {}
