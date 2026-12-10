import { fakerDE as faker } from "@faker-js/faker";
import { type Address, DEMO_ACCOUNTS } from "@shelfwise/shared";

import { CUSTOMER_COUNT, DAY, type DemoCustomer, HISTORY_DAYS } from "./demo-history.ts";

export function address(firstName: string, lastName: string): Address {
  const country = faker.helpers.weightedArrayElement([
    { value: "DE" as const, weight: 8 },
    { value: "AT" as const, weight: 1 },
    { value: "CH" as const, weight: 1 },
  ]);
  return {
    fullName: `${firstName} ${lastName}`,
    line1: faker.location.streetAddress(),
    postalCode: country === "DE" ? faker.location.zipCode("#####") : faker.location.zipCode("####"),
    city: faker.location.city(),
    country,
  };
}

export function buildDemoCustomers(start: number): DemoCustomer[] {
  return Array.from({ length: CUSTOMER_COUNT }, (_, i) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    // Customer 0 is the public demo customer: same random draws, so everyone else stays
    // the same, but the demo account gets real order history and reviews.
    if (i === 0) {
      const [first = "Rosa", last = "Reader"] = DEMO_ACCOUNTS.customer.name.split(" ");
      faker.internet.email();
      faker.number.int({ min: HISTORY_DAYS, max: 365 });
      return {
        email: DEMO_ACCOUNTS.customer.email,
        name: DEMO_ACCOUNTS.customer.name,
        createdAt: new Date(start - 200 * DAY),
        address: address(first, last),
      };
    }
    return {
      // example.com: reserved for examples, so no seeded address can reach a real inbox.
      email: faker.internet
        .email({ firstName, lastName, provider: "example.com", allowSpecialCharacters: false })
        .toLowerCase()
        .replace("@", `${i}@`),
      name: `${firstName} ${lastName}`,
      createdAt: new Date(start - faker.number.int({ min: HISTORY_DAYS, max: 365 }) * DAY),
      address: address(firstName, lastName),
    };
  });
}
