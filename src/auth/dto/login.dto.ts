import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'hr' })
  @IsString()
  username: string;

  @ApiProperty({ example: 'the password from your .env' })
  @IsString()
  @MinLength(1)
  password: string;
}
