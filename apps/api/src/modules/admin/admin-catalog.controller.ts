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
  Query,
} from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, QueryDto, ResponseDto } from "../../common/validation.js";
import { AdminCatalogService } from "./admin-catalog.service.js";
import { IsbnLookupService } from "./isbn-lookup.service.js";
import { UploadsService } from "./uploads.service.js";

class BookBody extends BodyDto("admin.books.create") {}
class BookUpdateBody extends BodyDto("admin.books.update") {}
class AdminBookResponse extends ResponseDto("admin.books.get") {}
class AdminBookListQuery extends QueryDto("admin.books.list") {}
class AdminBookListResponse extends ResponseDto("admin.books.list") {}
class IsbnLookupResponse extends ResponseDto("admin.isbnLookup") {}
class AuthorSearchQuery extends QueryDto("admin.authors.search") {}
class AuthorSearchResponse extends ResponseDto("admin.authors.search") {}
class AuthorBody extends BodyDto("admin.authors.create") {}
class AuthorUpdateBody extends BodyDto("admin.authors.update") {}
class AuthorResponse extends ResponseDto("admin.authors.create") {}
class WorkBody extends BodyDto("admin.works.create") {}
class WorkResponse extends ResponseDto("admin.works.create") {}
class UploadSignatureResponse extends ResponseDto("admin.uploads.sign") {}

@Controller("admin")
export class AdminCatalogController {
  constructor(
    private readonly catalog: AdminCatalogService,
    private readonly uploads: UploadsService,
    private readonly isbns: IsbnLookupService,
  ) {}

  @Get("isbn/:isbn")
  @ZodResponse({ type: IsbnLookupResponse })
  lookupIsbn(@Param("isbn") isbn: string) {
    return this.isbns.lookup(isbn);
  }

  @Get("authors")
  @ZodResponse({ type: AuthorSearchResponse })
  searchAuthors(@Query() query: AuthorSearchQuery) {
    return this.catalog.searchAuthors(query.q);
  }

  @Get("books")
  @ZodResponse({ type: AdminBookListResponse })
  listBooks(@Query() query: AdminBookListQuery) {
    return this.catalog.listBooks(query);
  }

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
