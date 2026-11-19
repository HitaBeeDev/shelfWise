import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, ResponseDto } from "../../common/validation.js";
import { CollectionsService } from "../products/collections.service.js";

class AdminCollectionListResponse extends ResponseDto("admin.collections.list") {}
class AdminCollectionResponse extends ResponseDto("admin.collections.get") {}
class CollectionBody extends BodyDto("admin.collections.create") {}

/** Curated collections in the admin panel (ADMIN only); the domain lives in ProductsModule. */
@Controller("admin/collections")
export class AdminCollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Get()
  @ZodResponse({ type: AdminCollectionListResponse })
  list() {
    return this.collections.adminList();
  }

  @Get(":id")
  @ZodResponse({ type: AdminCollectionResponse })
  get(@Param("id") id: string) {
    return this.collections.adminGet(id);
  }

  @Post()
  @ZodResponse({ type: AdminCollectionResponse, status: HttpStatus.CREATED })
  create(@Body() body: CollectionBody) {
    return this.collections.create(body);
  }

  @Patch(":id")
  @ZodResponse({ type: AdminCollectionResponse })
  update(@Param("id") id: string, @Body() body: CollectionBody) {
    return this.collections.update(id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string) {
    return this.collections.remove(id);
  }
}
