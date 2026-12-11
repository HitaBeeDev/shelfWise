import { area } from "../../define";

export const authGeneral = area({
  "forgot.meta": ["Forgot password", "Passwort vergessen"],
  "forgot.title": ["Forgot your password?", "Passwort vergessen?"],
  "forgot.description": [
    "Enter your email and we'll send you a link to choose a new one.",
    "Gib deine E-Mail ein, und wir schicken dir einen Link, um ein neues zu wählen.",
  ],
  "forgot.back": ["Back to sign in", "Zurück zur Anmeldung"],
  "forgot.sent": [
    "If an account exists for <b>{email}</b>, we've sent a link to reset the password. It works for 30 minutes. Check your spam folder if it doesn't arrive.",
    "Falls es ein Konto für <b>{email}</b> gibt, haben wir einen Link zum Zurücksetzen des Passworts geschickt. Er gilt 30 Minuten. Sieh in deinem Spam-Ordner nach, falls er nicht ankommt.",
  ],
  "forgot.form": ["Reset password", "Passwort zurücksetzen"],
  "forgot.send": ["Send reset link", "Link zum Zurücksetzen senden"],

  "register.meta": ["Create an account", "Konto erstellen"],
  "register.title": ["Create an account", "Konto erstellen"],
  "register.description": [
    "Order history, faster checkout, and reviews of the books you've read.",
    "Bestellverlauf, schnellerer Checkout und Rezensionen zu den Büchern, die du gelesen hast.",
  ],
  "register.already": ["Already have an account?", "Du hast schon ein Konto?"],
  "register.google": ["Sign up with Google", "Mit Google registrieren"],
  "register.form": ["Create account", "Konto erstellen"],
  "register.passwordHint": ["At least {min} characters.", "Mindestens {min} Zeichen."],
  "register.submit": ["Create account", "Konto erstellen"],
  "register.submitting": ["Creating account…", "Konto wird erstellt…"],
  // The register page's editorial panel.
  "register.panelHeavy": ["A new", "Ein neues"],
  "register.panelItalic": ["chapter", "Kapitel"],
  "register.panelLine": [
    "Find stories worth keeping. Make room for your next favourite book.",
    "Finde Geschichten, die bleiben. Mach Platz für dein nächstes Lieblingsbuch.",
  ],

  "reset.meta": ["Choose a new password", "Neues Passwort wählen"],
  "reset.broken": ["This link doesn't work", "Dieser Link funktioniert nicht"],
  "reset.brokenHint": [
    "It's incomplete or has been used already.",
    "Er ist unvollständig oder wurde schon benutzt.",
  ],
  "reset.newLink": ["Get a new link", "Neuen Link anfordern"],
  "reset.title": ["Choose a new password", "Neues Passwort wählen"],
  "reset.done": [
    "Your password is changed, and you've been signed out on every device.",
    "Dein Passwort ist geändert, und du wurdest auf allen Geräten abgemeldet.",
  ],
  "reset.newPassword": ["New password", "Neues Passwort"],
  "reset.submit": ["Set new password", "Neues Passwort speichern"],
  "reset.expired": [
    "Link expired? <link>Get a new one</link>",
    "Link abgelaufen? <link>Fordere einen neuen an</link>",
  ],

  // The sign-in page's editorial panel and form heading.
  "signin.club": ["The reader's club", "Der Leseclub"],
  "signin.good": ["Good to", "Schön, dass"],
  "signin.haveYou": ["have you", "du wieder"],
  "signin.back": ["back", "da bist"],
  "signin.panelLine": [
    "More stories. More discoveries. More reasons to turn the page.",
    "Mehr Geschichten. Mehr Entdeckungen. Mehr Gründe, weiterzublättern.",
  ],
});
