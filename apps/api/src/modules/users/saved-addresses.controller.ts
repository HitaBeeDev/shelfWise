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

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { SavedAddressesService } from "./saved-addresses.service.js";

class AddressesResponse extends ResponseDto("account.addresses") {}
class AddressAddBody extends BodyDto("account.addressAdd") {}
class AddressAddResponse extends ResponseDto("account.addressAdd") {}
class AddressUpdateBody extends BodyDto("account.addressUpdate") {}
class AddressUpdateResponse extends ResponseDto("account.addressUpdate") {}

const userId = (req: Request) => requestUser(req)!.id;

/** ★ Saved addresses (CHECKLIST 25.7): signed-in only, the owner's own. */
@Controller("account/addresses")
export class SavedAddressesController {
  constructor(private readonly addresses: SavedAddressesService) {}

  @Get()
  @ZodResponse({ type: AddressesResponse })
  list(@Req() req: Request) {
    return this.addresses.list(userId(req));
  }

  @Post()
  @ZodResponse({ type: AddressAddResponse, status: HttpStatus.CREATED })
  add(@Req() req: Request, @Body() body: AddressAddBody) {
    return this.addresses.add(userId(req), body);
  }

  @Patch(":id")
  @ZodResponse({ type: AddressUpdateResponse })
  update(@Req() req: Request, @Param("id") id: string, @Body() body: AddressUpdateBody) {
    return this.addresses.update(userId(req), id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("id") id: string) {
    return this.addresses.remove(userId(req), id);
  }
}
