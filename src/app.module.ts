import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { mkdirSync } from 'fs';
import { dirname } from 'path';
import { AuthModule } from './auth/auth.module';
import { EmployeesModule } from './employees/employees.module';
import { InvoicesModule } from './invoices/invoices.module';
import { PermissionsModule } from './permissions/permissions.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const location = config.get<string>('DATABASE_PATH', './data/app.sqlite');
        mkdirSync(dirname(location), { recursive: true });
        return {
          type: 'sqljs' as const,
          location,
          autoSave: true,
          autoLoadEntities: true,
          // Fine for a demo; use migrations for a real deployment.
          synchronize: true,
        };
      },
    }),
    AuthModule,
    PermissionsModule,
    EmployeesModule,
    InvoicesModule,
    SeedModule,
  ],
})
export class AppModule {}
