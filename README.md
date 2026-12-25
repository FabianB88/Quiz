# Sinterquiz

Pakjesavond-quiz voor op de TV. Iedereen antwoordt op de eigen telefoon; goed antwoord gaat voor snelheid.

- Open de site op de laptop/TV en deel de QR-code.
- Spelers stemmen per ronde op een van vier categorieën.
- De snelste goede draait aan het prijzenrad; prijzen groeien mee met de fase en het aantal kado's op de stapel.
- Achterstand geeft powerups, de koploper krijgt handicaps, af en toe een underdog-ronde en een superboost voor nummer 2.
- Muziekvragen: scan de QR-code naar Spotify, speel af en raad het jaar.

Verbinding loopt via PeerJS (WebRTC), er is geen eigen server nodig. Vragen staan in `vragen.js`.

## Sterrenburcht (kerstversie)

In `kerst/`: de grote kerstquiz in 3D. Laptop: https://fabianb88.github.io/Quiz/kerst/ , telefoons doen mee met de QR-code. De figuren en de zaal worden gemaakt met Blender (`kerst/bron`), vragen controleren gaat met `node kerst/controleer-vragen.mjs`.
