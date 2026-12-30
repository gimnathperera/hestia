# How the book is saved

Everything is stored on the device in IndexedDB (`src/data/db.ts`), and nothing is sent anywhere.

| Table | Key | Holds |
|---|---|---|
| `rituals` | `id` | Name, note, category, symbol, dated `schedules`, `archivedOn`, `rests`, `order` |
| `completions` | `ritualId` + `day` | One row per kept day, with the time it was marked |
| `sigils` | `id` | The day each sigil was first earned |
| `settings` | `key` | Court, movement, sound, vibration, tilt, week start, hemisphere, and dates for backups and the day's ceremony |

## The path of a change

1. `book` changes in memory and the page redraws.
2. `keeper.keep(...)` writes the change to a journal in `localStorage`, in the same instant. Browsers abandon database work when a page closes, so this is what protects a tap made just before leaving.
3. The change is written to the database as one transaction, in order.
4. The journal entry is removed and other open tabs are told to refresh.

If step 3 fails, the change stays in the journal, the user is told, and it is retried on the next change, on return to the app, on "Try again" and at the next launch. Every operation in `changes` can safely run twice.

To add a kind of change, write a function in `db.ts` with plain JSON arguments and add it to `changes`.

## Sigils

A sigil is kept from the day it is first earned, even if its ritual is later deleted or undone. The one exception is a slip: undoing on the same day withdraws a sigil earned by that press. `book.settle()` awards anything the record already deserves, shortly after launch and after a restore.

## Opening

`boot()` finishes any journal, reads the book, then draws the first page. If storage cannot be reached within 8 seconds the app says so and never shows an empty book in its place.

The court is also copied to `hestia-court` in `localStorage`, so the first paint has the right colours and its art starts loading before the database opens. The database always wins.

## Backups

A JSON file of rituals, kept days and earned sigils (`src/domain/backup.ts`). The first version's `{habits, logs}` files open too. Restoring replaces the book. Settings are not included. In the installed iPhone app the file goes through the share sheet. A backup is suggested every 30 days.

## Sample book

`/?sample` on the dev server opens a 119-day sample held in memory. It never touches saved data and is not in the production build.

## Archive

Restoring a ritual records the time away in `rests`. Those days were not asked for, so they never count as missed.
