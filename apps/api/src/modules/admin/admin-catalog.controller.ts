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
  UseGuards,
} from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { AdminGuard } from "../../common/admin.guard.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { AdminCatalogService } from "./admin-catalog.service.js";
import { UploadsService } from "./uploads.service.js";

class BookBody extends BodyDto("admin.books.create") {}
class BookUpdateBody extends BodyDto("admin.books.update") {}
class AdminBookResponse extends ResponseDto("admin.books.get") {}
class AuthorBody extends BodyDto("admin.authors.create") {}
class AuthorUpdateBody extends BodyDto("admin.authors.update") {}
class AuthorResponse extends ResponseDto("admin.authors.create") {}
class WorkBody extends BodyDto("admin.works.create") {}
class WorkResponse extends ResponseDto("admin.works.create") {}
class UploadSignatureResponse extends ResponseDto("admin.uploads.sign") {}

@Controller("admin")
@UseGuards(AdminGuard)
export class AdminCatalogController {
  constructor(
    private readonly catalog: AdminCatalogService,
    private readonly uploads: UploadsService,
  ) {}

  @Get("books/:id")
  @ZodResponse({ type: AdminBookResponse })
  getBook(@Param("id") id: string) {
    return this.catalog.getBook(id);
  }

  @Post("books")
  @ZodResponse({ type: AdminBookResponse, status: HttpStatus.CREATED })
  createBook(@Body() body: BookBody) {
    return this.catalog.createBook(body);
  }

  @Patch("books/:id")
  @ZodResponse({ type: AdminBookResponse })
  updateBook(@Param("id") id: string, @Body() body: BookUpdateBody) {
    return this.catalog.updateBook(id, body);
  }

  @Delete("books/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  deactivateBook(@Param("id") id: string) {
    return this.catalog.deactivateBook(id);
  }

  @Post("authors")
  @ZodResponse({ type: AuthorResponse, status: HttpStatus.CREATED })
  createAuthor(@Body() body: AuthorBody) {
    return this.catalog.createAuthor(body);
  }

  @Patch("authors/:id")
  @ZodResponse({ type: AuthorResponse })
  updateAuthor(@Param("id") id: string, @Body() body: AuthorUpdateBody) {
    return this.catalog.updateAuthor(id, body);
  }

  @Post("works")
  @ZodResponse({ type: WorkResponse, status: HttpStatus.CREATED })
  createWork(@Body() body: WorkBody) {
    return this.catalog.createWork(body);
  }

  /** Not 201: nothing is created, the browser gets values to upload with. */
  @Post("uploads/sign")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: UploadSignatureResponse })
  signUpload() {
    return this.uploads.signCoverUpload();
  }
}
