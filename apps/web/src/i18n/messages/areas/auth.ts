import { area } from "../define";

/** Sign in, register, password reset, email confirmation. */
export const auth = area({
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

  "protected.noAccess": ["No access", "Kein Zugriff"],
  "protected.noPermission": [
    "Your account doesn't have permission to view this page.",
    "Dein Konto hat keine Berechtigung für diese Seite.",
  ],
});
