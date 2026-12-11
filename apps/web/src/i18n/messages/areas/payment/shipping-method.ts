import { area } from "../../define";

export const paymentShippingMethod = area({
  // Shipping method
  "shipMethod.STANDARD": ["Standard (DHL)", "Standard (DHL)"],
  "shipMethod.EXPRESS": ["Express (DHL Express)", "Express (DHL Express)"],
  "shipMethod.days.STANDARD": ["2–4 working days", "2–4 Werktage"],
  "shipMethod.days.EXPRESS": ["next working day", "nächster Werktag"],
  "shipMethod.freeFrom": [" · free from {amount}", " · kostenlos ab {amount}"],

  // Pickup points
  "pickup.near": ["{label} near you", "{label} in deiner Nähe"],
  "pickup.demo": [
    "(demo locations, not real DHL data)",
    "(Demo-Standorte, keine echten DHL-Daten)",
  ],
  "pickup.enter": [
    "Enter a German postal code and town to see some.",
    "Gib eine deutsche Postleitzahl und einen Ort ein, um welche zu sehen.",
  ],
});
