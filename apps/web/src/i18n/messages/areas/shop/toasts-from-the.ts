import { area } from "../../define";

export const shopToastsFromThe = area({
  // Toasts from the wishlist, gift-claim, follow and bookshelf hooks
  "wishToast.defaultName": ["Wishlist", "Merkliste"],
  "wishToast.addFailed": [
    "Couldn't add it to your wishlist",
    "Konnte nicht auf deine Merkliste gesetzt werden",
  ],
  "wishToast.removeFailed": [
    "Couldn't remove it from your wishlist",
    "Konnte nicht von deiner Merkliste entfernt werden",
  ],
  "wishToast.createFailed": ["Couldn't create the list", "Die Liste konnte nicht erstellt werden"],
  "wishToast.changeFailed": ["Couldn't change the list", "Die Liste konnte nicht geändert werden"],
  "wishToast.deleteFailed": ["Couldn't delete the list", "Die Liste konnte nicht gelöscht werden"],
  "wishToast.bookFailed": ["Couldn't change that book", "Das Buch konnte nicht geändert werden"],
  "wishToast.listRemoveFailed": [
    "Couldn't remove it from the list",
    "Konnte nicht von der Liste entfernt werden",
  ],
  "claimToast.marked": ["Marked as bought", "Als gekauft markiert"],
  "claimToast.markedHint": ["Others with the link will see it.", "Andere mit dem Link sehen es."],
  "claimToast.markFailed": ["Couldn't mark it", "Konnte nicht markiert werden"],
  "claimToast.undoFailed": ["Couldn't undo it", "Konnte nicht rückgängig gemacht werden"],
  "followToast.followFailed": ["Couldn't follow this author", "Folgen hat nicht geklappt"],
  "followToast.unfollowFailed": ["Couldn't unfollow this author", "Entfolgen hat nicht geklappt"],
  "shelfToast.addFailed": [
    "Couldn't add it to your shelf",
    "Konnte nicht in dein Regal gestellt werden",
  ],
  "shelfToast.saveFailed": ["Couldn't save that", "Konnte nicht gespeichert werden"],
  "shelfToast.removeFailed": ["Couldn't remove it", "Konnte nicht entfernt werden"],
  "shelfToast.goalFailed": ["Couldn't save your goal", "Dein Ziel konnte nicht gespeichert werden"],
  "shelfToast.importStopped": ["The import stopped", "Der Import wurde abgebrochen"],
});
