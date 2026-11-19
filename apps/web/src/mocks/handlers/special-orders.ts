import {
  type AdminSpecialOrder,
  normalizeSpecialOrderIsbn,
  normalizeSpecialOrderText,
  SPECIAL_ORDER_OPEN_LIMIT,
  type SpecialOrder,
  type SpecialOrderStatus,
} from "@shelfwise/shared";

import { db, type MockSpecialOrder, nextId } from "../db";
import { badRequest, conflict, handle, notFound, paginate } from "../define";

/** Like the API's view: the book link only while it's AVAILABLE and the book is active. */
function view(row: MockSpecialOrder): SpecialOrder {
  const product = row.productId ? db.products.find((p) => p.id === row.productId) : undefined;
  const { userId: _user, productId: _product, ...rest } = row;
  return {
    ...rest,
    book:
      row.status === "AVAILABLE" && product?.isActive
        ? { slug: product.slug, title: product.title }
        : null,
  };
}

function adminView(row: MockSpecialOrder): AdminSpecialOrder {
  const user = db.users.find((u) => u.id === row.userId);
  return {
    ...view(row),
    customer: { id: row.userId, name: user?.name ?? "?", email: user?.email ?? "?@example.test" },
  };
}

const STATUS_ORDER: Record<SpecialOrderStatus, number> = { OPEN: 0, AVAILABLE: 1, UNAVAILABLE: 2 };

/** Special orders (CHECKLIST 25.1), behaving like the real API. */
export const specialOrderHandlers = [
  handle("specialOrders.list", ({ user }) => {
    if (!user) throw notFound("User");
    const items = db.specialOrders
      .filter((r) => r.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { items: db.settings.empty ? [] : items.map(view) };
  }),

  handle("specialOrders.create", ({ user, body }) => {
    if (!user) throw notFound("User");
    const open = db.specialOrders.filter((r) => r.userId === user.id && r.status === "OPEN");
    if (open.length >= SPECIAL_ORDER_OPEN_LIMIT) {
      throw conflict(
        `You have ${SPECIAL_ORDER_OPEN_LIMIT} open requests. Wait for an answer or remove one first.`,
      );
    }
    const row: MockSpecialOrder = {
      id: nextId("spo"),
      userId: user.id,
      productId: null,
      title: body.title.trim(),
      author: normalizeSpecialOrderText(body.author),
      isbn: normalizeSpecialOrderIsbn(body.isbn),
      format: body.format === "ANY" ? null : body.format,
      note: normalizeSpecialOrderText(body.note),
      status: "OPEN",
      staffNote: null,
      createdAt: new Date().toISOString(),
      answeredAt: null,
    };
    db.specialOrders.push(row);
    return view(row);
  }),

  handle("specialOrders.remove", ({ user, params }) => {
    if (!user) throw notFound("User");
    const row = db.specialOrders.find((r) => r.id === params.id);
    if (!row) return;
    if (row.userId !== user.id) throw notFound("Request");
    db.specialOrders = db.specialOrders.filter((r) => r.id !== row.id);
  }),

  handle("admin.specialOrders.list", ({ query }) => {
    const rows = db.specialOrders
      .filter((r) => !query.status || r.status === query.status)
      .sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.createdAt.localeCompare(b.createdAt),
      );
    return paginate(rows.map(adminView), query.page, query.limit);
  }),

  handle("admin.specialOrders.update", ({ params, body }) => {
    const row = db.specialOrders.find((r) => r.id === params.id);
    if (!row) throw notFound("Request");
    if (body.status === "OPEN") {
      Object.assign(row, { status: "OPEN", staffNote: null, productId: null, answeredAt: null });
      return adminView(row);
    }
    let productId: string | null = null;
    if (body.status === "AVAILABLE") {
      const book = db.products.find((p) => p.isbn === body.isbn && p.isActive);
      if (!book) {
        const message = "No active book with this ISBN in the catalog. Add it first.";
        throw badRequest(message, { fieldErrors: { isbn: [message] } });
      }
      productId = book.id;
    }
    Object.assign(row, {
      status: body.status,
      staffNote: normalizeSpecialOrderText(body.staffNote),
      productId,
      answeredAt: new Date().toISOString(),
    });
    return adminView(row);
  }),
];
