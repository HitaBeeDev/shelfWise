import { Body, Controller, Get, HttpStatus, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { ZodResponse } from "nestjs-zod";

import { OperationId } from "../../common/swagger.js";
import { BodyDto, QueryDto, ResponseDto } from "../../common/validation.js";
import { AdminAuthorsService } from "./catalog/admin-authors.service.js";
import { AdminWorksService } from "./catalog/admin-works.service.js";

class AuthorSearchQuery extends QueryDto("admin.authors.search") {}
class AuthorSearchResponse extends ResponseDto("admin.authors.search") {}
class AuthorBody extends BodyDto("admin.authors.create") {}
class AuthorUpdateBody extends BodyDto("admin.authors.update") {}
class AuthorResponse extends ResponseDto("admin.authors.create") {}
class WorkBody extends BodyDto("admin.works.create") {}
class WorkResponse extends ResponseDto("admin.works.create") {}

/** The author picker and the author and work forms of the book editor. */
@ApiTags("AdminCatalog")
@Controller("admin")
export class AdminAuthorsController {
  constructor(
    private readonly authors: AdminAuthorsService,
    private readonly works: AdminWorksService,
  ) {}

  @Get("authors")
  @OperationId("AdminCatalogController_searchAuthors")
  @ZodResponse({ type: AuthorSearchResponse })
  searchAuthors(@Query() query: AuthorSearchQuery) {
    return this.authors.searchAuthors(query.q);
  }

  @Post("authors")
  @OperationId("AdminCatalogController_createAuthor")
  @ZodResponse({ type: AuthorResponse, status: HttpStatus.CREATED })
  createAuthor(@Body() body: AuthorBody) {
    return this.authors.createAuthor(body);
  }

  @Patch("authors/:id")
  @OperationId("AdminCatalogController_updateAuthor")
  @ZodResponse({ type: AuthorResponse })
  updateAuthor(@Param("id") id: string, @Body() body: AuthorUpdateBody) {
    return this.authors.updateAuthor(id, body);
  }

  @Post("works")
  @OperationId("AdminCatalogController_createWork")
  @ZodResponse({ type: WorkResponse, status: HttpStatus.CREATED })
  createWork(@Body() body: WorkBody) {
    return this.works.createWork(body);
  }
}
