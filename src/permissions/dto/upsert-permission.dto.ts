import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpsertPermissionDto {
  @ApiProperty({ example: 'hr', description: 'Role name' })
  @IsString()
  role: string;

  @ApiProperty({ example: 'employees', description: 'Form key' })
  @IsString()
  form: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  canView?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  canCreate?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  canEdit?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  canDelete?: boolean;

  @ApiPropertyOptional({
    type: [String],
    nullable: true,
    example: ['name', 'email'],
    description: 'Writable fields. Omit or send null to allow every visible field.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedFields?: string[] | null;

  @ApiPropertyOptional({
    type: [String],
    example: ['ssn'],
    description: 'Fields stripped from responses. Defaults to none.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hiddenFields?: string[];
}
