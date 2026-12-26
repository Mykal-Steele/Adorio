# Fonts

Latin subsets from Google Fonts, kept in the repo so builds don't download anything.
They're all under the SIL Open Font License 1.1, see `OFL.txt`.

| File | Family | Used for |
| --- | --- | --- |
| `playfair-display.woff2`, `playfair-display-italic.woff2` | Playfair Display (variable weight) | headings |
| `karla.woff2` | Karla (variable weight) | body and UI text |
| `courier-prime-400.woff2`, `courier-prime-700.woff2` | Courier Prime | main buttons, terminal |
| `patrick-hand.woff2` | Patrick Hand | the theme tip |
| `league-spartan.woff2` | League Spartan (variable weight) | headings and big numbers on the home page |
| `figtree.woff2` | Figtree (variable weight) | text on the home page |

To update one, fetch `https://fonts.googleapis.com/css2?family=<Family>` with a current
browser user agent and take the file under the `/* latin */` block.
