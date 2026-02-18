import { IsString, IsOptional, IsInt, IsBoolean } from 'class-validator';

export class CreateRoomDto {
  @IsString()
  name: string;

  @IsInt()
  @IsOptional()
  floor?: number;

  @IsString()
  @IsOptional()
  type?: string;
}

export class UpdateRoomDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsInt()
  @IsOptional()
  floor?: number;

  @IsString()
  @IsOptional()
  type?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class CreateBedDto {
  @IsString()
  roomId: string;

  @IsString()
  number: string;
}

export class UpdateBedDto {
  @IsBoolean()
  @IsOptional()
  isOccupied?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
