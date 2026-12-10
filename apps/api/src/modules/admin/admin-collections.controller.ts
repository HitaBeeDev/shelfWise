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
import { AdminCollectionsService } from "../products/collections/admin-collections.service.js";
import { CollectionEditor } from "../products/collections/collection-editor.service.js";

class AdminCollectionListResponse extends ResponseDto("admin.collections.list") {}
class AdminCollectionResponse extends ResponseDto("admin.collections.get") {}
class CollectionBody extends BodyDto("admin.collections.create") {}

@Controller("admin/collections")
export class AdminCollectionsController {
  constructor(
    private readonly collections: AdminCollectionsService,
    private readonly editor: CollectionEditor,
  ) {}

  @Get()
  @ZodResponse({ type: AdminCollectionListResponse })
  list() {
    return this.collections.list();
  }

  @Get(":id")
  @ZodResponse({ type: AdminCollectionResponse })
  get(@Param("id") id: string) {
    return this.collections.get(id);
  }

  @Post()
  @ZodResponse({ type: AdminCollectionResponse, status: HttpStatus.CREATED })
  create(@Body() body: CollectionBody) {
    return this.editor.create(body);
  }

  @Patch(":id")
  @ZodResponse({ type: AdminCollectionResponse })
  update(@Param("id") id: string, @Body() body: CollectionBody) {
    return this.editor.update(id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string) {
    return this.editor.remove(id);
  }
}
