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
import { AdminBookEditor } from "./catalog/admin-book-editor.service.js";
import { AdminBooksService } from "./catalog/admin-books.service.js";
import { IsbnLookupService } from "./isbn-lookup.service.js";
import { UploadsService } from "./uploads.service.js";

class BookBody extends BodyDto("admin.books.create") {}
class BookUpdateBody extends BodyDto("admin.books.update") {}
class AdminBookResponse extends ResponseDto("admin.books.get") {}
class AdminBookListQuery extends QueryDto("admin.books.list") {}
class AdminBookListResponse extends ResponseDto("admin.books.list") {}
class IsbnLookupResponse extends ResponseDto("admin.isbnLookup") {}
class UploadSignatureResponse extends ResponseDto("admin.uploads.sign") {}

@Controller("admin")
export class AdminCatalogController {
  constructor(
    private readonly books: AdminBooksService,
    private readonly editor: AdminBookEditor,
    private readonly uploads: UploadsService,
    private readonly isbns: IsbnLookupService,
  ) {}

  @Get("isbn/:isbn")
  @ZodResponse({ type: IsbnLookupResponse })
  lookupIsbn(@Param("isbn") isbn: string) {
    return this.isbns.lookup(isbn);
  }

  @Get("books")
  @ZodResponse({ type: AdminBookListResponse })
  listBooks(@Query() query: AdminBookListQuery) {
    return this.books.listBooks(query);
  }

  @Get("books/:id")
  @ZodResponse({ type: AdminBookResponse })
  getBook(@Param("id") id: string) {
    return this.books.getBook(id);
  }

  @Post("books")
  @ZodResponse({ type: AdminBookResponse, status: HttpStatus.CREATED })
  createBook(@Body() body: BookBody) {
    return this.editor.createBook(body);
  }

  @Patch("books/:id")
  @ZodResponse({ type: AdminBookResponse })
  updateBook(@Param("id") id: string, @Body() body: BookUpdateBody) {
    return this.editor.updateBook(id, body);
  }

  @Delete("books/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  deactivateBook(@Param("id") id: string) {
    return this.books.deactivateBook(id);
  }

  /** Not 201: nothing is created. */
  @Post("uploads/sign")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: UploadSignatureResponse })
  signUpload() {
    return this.uploads.signCoverUpload();
  }
}
