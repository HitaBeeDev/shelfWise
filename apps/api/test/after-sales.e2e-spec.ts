import { setupAfterSales } from "./after-sales.fixture.js";
import { cancellationCases } from "./after-sales-cancellation.cases.js";
import { customerCases } from "./after-sales-customer.cases.js";
import { returnCases } from "./after-sales-returns.cases.js";

describe("after-sales (database)", () => {
  const fixture = setupAfterSales();
  cancellationCases(fixture);
  returnCases(fixture);
  customerCases(fixture);
});
