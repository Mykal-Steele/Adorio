# Fonts

Latin subsets from Google Fonts, kept in the repo so builds don't download anything.
All of them are under the SIL Open Font License 1.1, see `OFL.txt`.

| File | Family | Used for |
| --- | --- | --- |
| `playfair-display.woff2`, `playfair-display-italic.woff2` | Playfair Display (variable weight) | headings |
| `karla.woff2` | Karla (variable weight) | body and UI text |
| `courier-prime-400.woff2`, `courier-prime-700.woff2` | Courier Prime | main buttons, terminal |
| `patrick-hand.woff2` | Patrick Hand | the theme tip |
| `hanken-grotesk.woff2` | Hanken Grotesk (variable weight) | all text on the home page |
| `packet-*.woff2` | Bagel Fat One, Chango, Dela Gothic One, Lilita One, Rammetto One, Shrikhand | names on the packets and the sign |

To update one, fetch `https://fonts.googleapis.com/css2?family=<Family>` with a current
browser user agent and take the file under the `/* latin */` block.

The `packet-` files hold only the letters printed on the packets. After changing a name, fetch
them again with those letters in `&text=`.
