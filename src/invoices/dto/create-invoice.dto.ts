import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { INVOICE_STATUSES, InvoiceStatus } from '../invoice.entity';

export class CreateInvoiceDto {
  @ApiProperty({ example: 'INV-2024-0100' })
  @IsString()
  number: string;

  @ApiProperty({ example: 'Contoso Ltd' })
  @IsString()
  customer: string;

  @ApiProperty({ example: 1250.5 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiPropertyOptional({ enum: [...INVOICE_STATUSES], default: 'draft' })
  @IsOptional()
  @IsIn([...INVOICE_STATUSES])
  status?: InvoiceStatus;

  @ApiPropertyOptional({ example: 'Customer disputes line 3' })
  @IsOptional()
  @IsString()
  internalNotes?: string;
}
