import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { BlogService } from './blog.service.js';
import {
  AdminBlogQueryDto,
  BlogQueryDto,
  CreateBlogCategoryDto,
  CreateBlogDto,
  SlugCheckDto,
  UpdateBlogDto,
} from './blog.dto.js';

@ApiTags('Blogs')
@Controller('blogs')
export class BlogController {
  constructor(private readonly blogs: BlogService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Published posts (paginated; filter by category, tag or search)' })
  list(@Query() q: BlogQueryDto) {
    return this.blogs.listPublic(q);
  }

  @Public()
  @Get('categories')
  categories() {
    return this.blogs.categories();
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'One published post by slug, plus related posts. Returns { redirectTo } for renamed slugs.' })
  findOne(@Param('slug') slug: string) {
    return this.blogs.findBySlug(slug);
  }
}

@ApiTags('Admin · Blogs')
@ApiCookieAuth()
@Controller('admin/blogs')
export class AdminBlogController {
  constructor(private readonly blogs: BlogService) {}

  @Get()
  list(@Query() q: AdminBlogQueryDto) {
    return this.blogs.listAdmin(q);
  }

  @Get('slug-check')
  @ApiOperation({ summary: 'Is this slug free? Used for live validation in the editor' })
  slugCheck(@Query() q: SlugCheckDto) {
    return this.blogs.slugAvailable(q.slug, q.excludeId);
  }

  @Post('categories')
  createCategory(@Body() dto: CreateBlogCategoryDto) {
    return this.blogs.createCategory(dto.name);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Any post by id (used for editing and preview)' })
  findOne(@Param('id') id: string) {
    return this.blogs.findById(id);
  }

  @Post()
  create(@Body() dto: CreateBlogDto, @CurrentAdmin() admin: AuthAdmin) {
    return this.blogs.create(dto, admin.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBlogDto, @CurrentAdmin() admin: AuthAdmin) {
    return this.blogs.update(id, dto, admin.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentAdmin() admin: AuthAdmin) {
    return this.blogs.remove(id, admin.id);
  }
}
