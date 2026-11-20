import { Module } from "@nestjs/common";

import { GenresController } from "./genres.controller.js";
import { GenresService } from "./genres.service.js";

/**
 * The genre tree (one level: Fiction → Mystery) for navigation and filters.
 *
 * Contract routes: genres.*.
 */
@Module({ controllers: [GenresController], providers: [GenresService], exports: [GenresService] })
export class GenresModule {}
