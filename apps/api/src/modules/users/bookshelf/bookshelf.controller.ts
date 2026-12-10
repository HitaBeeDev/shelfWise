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
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { BookshelfService } from "./bookshelf.service.js";
import { ShelfEntryCreator } from "./shelf-entry-creator.service.js";
import { ShelfEntryEditor } from "./shelf-entry-editor.service.js";
import { ShelfImport } from "./shelf-import.service.js";

class BookshelfResponse extends ResponseDto("account.bookshelf") {}
class ShelfBookResponse extends ResponseDto("account.bookshelfBook") {}
class ShelfAddBody extends BodyDto("account.bookshelfAdd") {}
class ShelfAddResponse extends ResponseDto("account.bookshelfAdd") {}
class ShelfUpdateBody extends BodyDto("account.bookshelfUpdate") {}
class ShelfUpdateResponse extends ResponseDto("account.bookshelfUpdate") {}
class ShelfImportBody extends BodyDto("account.bookshelfImport") {}
class ShelfImportResponse extends ResponseDto("account.bookshelfImport") {}
class ReadingGoalBody extends BodyDto("account.readingGoal") {}

const userId = (req: Request) => signedInUser(req).id;

@Controller("account/bookshelf")
export class BookshelfController {
  constructor(
    private readonly shelf: BookshelfService,
    private readonly creator: ShelfEntryCreator,
    private readonly editor: ShelfEntryEditor,
    private readonly importer: ShelfImport,
  ) {}

  @Get()
  @ZodResponse({ type: BookshelfResponse })
  all(@Req() req: Request) {
    return this.shelf.shelf(userId(req));
  }

  @Get("book/:productId")
  @ZodResponse({ type: ShelfBookResponse })
  book(@Req() req: Request, @Param("productId") productId: string) {
    return this.shelf.book(userId(req), productId);
  }

  @Post()
  @ZodResponse({ type: ShelfAddResponse, status: HttpStatus.CREATED })
  add(@Req() req: Request, @Body() body: ShelfAddBody) {
    return this.creator.add(userId(req), body);
  }

  @Post("import")
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ type: ShelfImportResponse })
  import(@Req() req: Request, @Body() body: ShelfImportBody) {
    return this.importer.import(userId(req), body);
  }

  @Post("goals")
  @HttpCode(HttpStatus.NO_CONTENT)
  goal(@Req() req: Request, @Body() body: ReadingGoalBody) {
    return this.shelf.setGoal(userId(req), body);
  }

  @Patch(":id")
  @ZodResponse({ type: ShelfUpdateResponse })
  update(@Req() req: Request, @Param("id") id: string, @Body() body: ShelfUpdateBody) {
    return this.editor.update(userId(req), id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("id") id: string) {
    return this.shelf.remove(userId(req), id);
  }
}
