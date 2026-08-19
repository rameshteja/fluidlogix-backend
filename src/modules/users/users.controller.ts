import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { StorageService } from '../storage/storage.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly storageService: StorageService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all users with filtering, search, and pagination' })
  async findAll(@Query() filterDto: UserFilterDto) {
    return this.usersService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user details by ID' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'ADMIN', 'COMPANY_ADMIN')
  @ApiOperation({ summary: 'Create a new user record' })
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Post(':id/documents')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'profileImage', maxCount: 1 },
      { name: 'addressProof', maxCount: 1 },
      { name: 'drivingLicenseDoc', maxCount: 1 },
      { name: 'panCardDoc', maxCount: 1 },
      { name: 'companyRegistrationDoc', maxCount: 1 },
    ]),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload profile image & role-specific documents for user' })
  async uploadDocuments(
    @Param('id') id: string,
    @UploadedFiles()
    files: {
      profileImage?: Express.Multer.File[];
      addressProof?: Express.Multer.File[];
      drivingLicenseDoc?: Express.Multer.File[];
      panCardDoc?: Express.Multer.File[];
      companyRegistrationDoc?: Express.Multer.File[];
    },
  ) {
    const updatePayload: any = {};

    if (files?.profileImage?.[0]) {
      updatePayload.profileImage = await this.storageService.saveFile(files.profileImage[0], 'profiles');
    }
    if (files?.addressProof?.[0]) {
      updatePayload.addressProof = await this.storageService.saveFile(files.addressProof[0], 'documents');
    }
    if (files?.drivingLicenseDoc?.[0]) {
      updatePayload.drivingLicenseDoc = await this.storageService.saveFile(files.drivingLicenseDoc[0], 'licenses');
    }
    if (files?.panCardDoc?.[0]) {
      updatePayload.panCardDoc = await this.storageService.saveFile(files.panCardDoc[0], 'pancards');
    }
    if (files?.companyRegistrationDoc?.[0]) {
      updatePayload.companyRegistrationDoc = await this.storageService.saveFile(files.companyRegistrationDoc[0], 'certificates');
    }

    return this.usersService.update(id, updatePayload);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'ADMIN', 'COMPANY_ADMIN')
  @ApiOperation({ summary: 'Update an existing user record' })
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Delete a user record' })
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
