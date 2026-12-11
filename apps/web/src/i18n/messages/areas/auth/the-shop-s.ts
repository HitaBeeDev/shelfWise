import { area } from "../../define";

export const authTheShopS = area({
  // The shop's statement (home.statement), at the foot of the panel.
  "signin.statement": ["Read differently.", "Lies anders."],
  "signin.account": ["Your Shelfwise account", "Dein Shelfwise-Konto"],
  "signin.heading": ["Sign in", "Anmelden"],
  "signin.submitting": ["Signing in…", "Anmeldung läuft…"],
  "signin.meta": ["Sign in", "Anmelden"],
  "signin.title": ["Welcome back", "Willkommen zurück"],
  "signin.description": [
    "Sign in to see your orders and check out faster.",
    "Melde dich an, um deine Bestellungen zu sehen und schneller zu bezahlen.",
  ],
  "signin.new": ["New here?", "Neu hier?"],
  "signin.create": ["Create an account", "Konto erstellen"],
  "signin.forgot": ["Forgot your password?", "Passwort vergessen?"],

  "google.continue": ["Continue with Google", "Weiter mit Google"],
  "google.or": ["or with email", "oder mit E-Mail"],
  "google.error.google": [
    "Signing in with Google didn't work. Please try again.",
    "Die Anmeldung mit Google hat nicht geklappt. Bitte versuch es noch einmal.",
  ],
  "google.error.google-off": [
    "Google sign-in isn't set up here yet. Use your email instead.",
    "Die Anmeldung mit Google ist hier noch nicht eingerichtet. Nutze stattdessen deine E-Mail.",
  ],
  "google.error.google-link": [
    "An account with this email exists but isn't confirmed yet. Sign in with your password and confirm your email, then Google works too.",
    "Es gibt ein Konto mit dieser E-Mail, das noch nicht bestätigt ist. Melde dich mit deinem Passwort an und bestätige deine E-Mail, dann klappt auch Google.",
  ],
  "google.error.google-unverified": [
    "Your Google account's email isn't verified, so we can't use it here.",
    "Die E-Mail deines Google-Kontos ist nicht bestätigt, deshalb können wir sie hier nicht nutzen.",
  ],

  "verify.meta": ["Confirm your email", "E-Mail bestätigen"],
  "verify.confirmed": ["Your email is confirmed", "Deine E-Mail ist bestätigt"],
  "verify.nothing": ["Nothing more to do here.", "Hier ist nichts mehr zu tun."],
  "verify.check": ["Check your inbox", "Sieh in dein Postfach"],
  "verify.sentTo": [
    "We sent a link to <b>{email}</b>. Click it to confirm your email. It works for 24 hours.",
    "Wir haben einen Link an <b>{email}</b> geschickt. Klick darauf, um deine E-Mail zu bestätigen. Er gilt 24 Stunden.",
  ],
  "verify.click": [
    "Click the link we emailed you to confirm your email. It works for 24 hours.",
    "Klick auf den Link in unserer E-Mail, um deine Adresse zu bestätigen. Er gilt 24 Stunden.",
  ],
  "verify.spam": [
    "Can't find it? Look in your spam or promotions folder.",
    "Nicht gefunden? Sieh im Spam- oder Werbeordner nach.",
  ],
  "verify.canShop": [
    "You can already shop and check out. Confirming lets us link guest orders made with this email to your account.",
    "Du kannst schon einkaufen und bezahlen. Nach der Bestätigung verknüpfen wir Gastbestellungen mit dieser E-Mail mit deinem Konto.",
  ],
  "verify.signInForLink": [
    "Sign in to get a new link",
    "Melde dich an, um einen neuen Link zu bekommen",
  ],
  "verify.continueShopping": ["Continue shopping", "Weiter einkaufen"],
  "verify.resendFailed": [
    "Couldn't send the email. Please try again.",
    "Die E-Mail konnte nicht gesendet werden. Bitte versuch es erneut.",
  ],
  "verify.resendIn": ["Sent. Resend in {seconds}s", "Gesendet. Erneut senden in {seconds} s"],
  "verify.resend": ["Resend the link", "Link erneut senden"],
  "verify.resent": [
    "We sent a new link. The old one no longer works.",
    "Wir haben einen neuen Link geschickt. Der alte funktioniert nicht mehr.",
  ],
  "verify.failedGeneric": [
    "We couldn't confirm your email just now. Please try the link again.",
    "Wir konnten deine E-Mail gerade nicht bestätigen. Bitte versuch den Link noch einmal.",
  ],
  "verify.confirming": ["Confirming your email…", "Deine E-Mail wird bestätigt…"],
  "verify.moment": ["One moment.", "Einen Moment."],
  "verify.done": ["Email confirmed", "E-Mail bestätigt"],
  "verify.thanks": ["Thanks! Your account is all set.", "Danke! Dein Konto ist startklar."],
  "verify.guestOrders": [
    "Orders you placed as a guest with this email are now in your account.",
    "Bestellungen, die du als Gast mit dieser E-Mail aufgegeben hast, sind jetzt in deinem Konto.",
  ],
  "verify.seeOrders": ["See my orders", "Meine Bestellungen ansehen"],
  "verify.didntWork": ["This link didn't work", "Dieser Link hat nicht funktioniert"],
});
