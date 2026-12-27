# Poymay · Catch Me If You Can

[Original Russian README](README.md)

Poymay is a spy game for Android and the web. A round can have one spy, several, everyone or no one. Even a player who knows their own role has to decide how much they can infer about everyone else.

## Playing on separate phones

One player creates a game. Others join with a code or scan it. The game engine uses the same seed and round number on each device to reproduce the deal locally. The phones do not need a central server to assign roles.

## Where the game lives

| Path | Responsibility |
| --- | --- |
| `web/src/engine.js` | Random choices, role assignment, game codes and round state |
| `web/src/data.js` | Word sets |
| `web/src/ui.js` | Player interactions and screens |
| `web/src/template.html` and `style.css` | Layout and presentation |
| `app/src/main/java/ru/poymay/spy/MainActivity.java` | Android camera access, navigation and sharing |

Run `python3 web/build.py` from the repository root after changing the web source. It produces `web/dist/index.html` for browsers and `app/src/main/assets/index.html` for Android. Open the root project in Android Studio for a local build. The release workflow is in `.github/workflows/build.yml`.

See the original README for existing license notices and third-party credits.
