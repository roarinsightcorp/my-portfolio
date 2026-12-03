import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../identity/decorators/current-user.decorator';
import { Permissions } from '../identity/decorators/permissions.decorator';
import { Public } from '../identity/decorators/public.decorator';
import {
  CreateInquiryDto,
  InquiryFilterQueryDto,
  UpdateInquiryDto,
} from './dto/inquiry.dto';
import { InquiriesService } from './inquiries.service';

@ApiTags('Inquiries & Leads')
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Submit a contact, discovery, partnership, or training inquiry' })
  submit(
    @Body() dto: CreateInquiryDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.inquiriesService.submit(dto, userId);
  }

  @ApiBearerAuth()
  @Permissions('inquiries.leads.read')
  @Get()
  @ApiOperation({ summary: 'List and filter submitted inquiries (Staff/Admin)' })
  list(@Query() query: InquiryFilterQueryDto) {
    return this.inquiriesService.list(query);
  }

  @ApiBearerAuth()
  @Permissions('inquiries.leads.read')
  @Get(':id')
  @ApiOperation({ summary: 'Get inquiry details by ID' })
  getOne(@Param('id') id: string) {
    return this.inquiriesService.findById(id);
  }

  @ApiBearerAuth()
  @Permissions('inquiries.leads.update')
  @Patch(':id')
  @ApiOperation({ summary: 'Update inquiry status, assignee, or internal notes' })
  update(@Param('id') id: string, @Body() dto: UpdateInquiryDto) {
    return this.inquiriesService.update(id, dto);
  }
}
