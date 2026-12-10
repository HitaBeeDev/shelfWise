import { Module } from "@nestjs/common";

import { BookshelfController } from "./bookshelf.controller.js";
import { BookshelfService } from "./bookshelf.service.js";
import { ShelfEntryCreator } from "./shelf-entry-creator.service.js";
import { ShelfEntryEditor } from "./shelf-entry-editor.service.js";
import { ShelfImport } from "./shelf-import.service.js";
import { ShelfPurchases } from "./shelf-purchases.service.js";

/** Part of the users domain: the reader's private bookshelf and reading goals. */
@Module({
  controllers: [BookshelfController],
  providers: [BookshelfService, ShelfEntryCreator, ShelfEntryEditor, ShelfImport, ShelfPurchases],
})
export class BookshelfModule {}
