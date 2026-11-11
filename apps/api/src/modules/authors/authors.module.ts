import { Module } from "@nestjs/common";

import { AuthorsController } from "./authors.controller.js";
import { AuthorsService } from "./authors.service.js";

/**
 * Author pages: an author and their books.
 *
 * Contract routes: authors.*.
 */
@Module({ controllers: [AuthorsController], providers: [AuthorsService] })
export class AuthorsModule {}
