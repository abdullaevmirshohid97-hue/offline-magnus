import { Controller, Post, Body, UseGuards, Request, Headers } from '@nestjs/common';
import { BillingService } from './billing.service';
import { QuickBillingDto } from './dto/quick-billing.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { getLangFromHeader } from '../common/i18n/messages';

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Post('quick')
  async quickBill(
    @Body() dto: QuickBillingDto,
    @Request() req: any,
    @Headers('accept-language') acceptLanguage: string,
  ) {
    const lang = getLangFromHeader(acceptLanguage);
    return this.billingService.quickBill(dto, req.user.clinicId, req.user.id, lang);
  }
}
