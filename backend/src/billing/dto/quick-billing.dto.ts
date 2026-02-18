import { IsString, IsNumber, IsArray, IsOptional, IsEnum, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';

class BillingLineDto {
  @IsString()
  procedureId: string;

  @IsString()
  description: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  unitPrice: number;
}

export class QuickBillingDto {
  @IsString()
  patientId: string;

  @IsString()
  doctorId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BillingLineDto)
  items: BillingLineDto[];

  @IsNumber()
  @Min(0)
  amount: number;

  @IsEnum(['CASH', 'CARD', 'BANK_TRANSFER', 'OTHER'])
  paymentMethod: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
