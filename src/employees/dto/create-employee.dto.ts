import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNumber, IsString, Matches, Min } from 'class-validator';

export class CreateEmployeeDto {
  @ApiProperty({ example: 'Dana Whitfield' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'dana.whitfield@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 72000 })
  @IsNumber()
  @Min(0)
  salary: number;

  @ApiProperty({ example: '900-00-0100', description: 'Format NNN-NN-NNNN' })
  @Matches(/^\d{3}-\d{2}-\d{4}$/, { message: 'ssn must match NNN-NN-NNNN' })
  ssn: string;

  @ApiProperty({ example: 'Engineering' })
  @IsString()
  department: string;
}
