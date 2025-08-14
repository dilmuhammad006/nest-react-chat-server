import { Module } from '@nestjs/common';
import { GatewayService } from './gateway.service';
import { PrismaService } from '../prisma';

@Module({
  providers: [GatewayService, PrismaService],
})
export class GatewayModule {}
