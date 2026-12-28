# In the Pit — Joren Van Utterbeeck

Pak de zip volledig uit en open index.html in Chrome, Edge of Firefox. De drie pagina's, fonts, Three.js, ScrollTrigger en GSAP werken lokaal. Bij openen via een bestand kan de browser het onthouden van de themakeuze beperken.

## Bediening

Gebruik de pijlen of veeg over de foto's. Klik op het middelste beeld om het te vergroten. Kies bij Selected work de grid of de 3D-weergave en filter per categorie. Met Escape sluit je de foto. De instelling voor minder beweging wordt bij het openen van de pagina gelezen.

## Aanpassen

De galerij toont 12 beelden per keer. Via de keuzelijst kun je per artiest of locatie filteren. Kies Alles om beide filters te wissen. De 3D-weergave en de vergroting doorlopen alle foto’s van de selectie.

Pas captions en categorieën rechtstreeks in photos.js aan. Elke rij bevat ID, categorie (1 concert, 2 portret, 3 club), caption, oorspronkelijke breedte en hoogte, horizontaal focuspunt in procent en extensie. De bestandsnamen vind je terug in foto-index.csv. Dit is een afzonderlijk overzicht voor de fotograaf. De website leest alleen photos.js. Je kunt HTML en styles.css meteen bewerken. De lens gebruikt zes foto’s met ID 4, 7, 1, 11, 3 en 6. De bijschriften volgen photos.js. De beelden zijn in src/glass.js ingesloten zodat WebGL ook lokaal werkt. Pas die reeks mee aan als je de introfoto’s vervangt.

De browser gebruikt app.js. Voer alleen na wijzigingen in src/main.js met Node.js in deze map eerst npm install en daarna npm run build uit. De bundel gebruikt Three.js CSS3DRenderer voor de foto's en perspectiefprojectie op canvas voor de geluidsgolf.

## Hosting en contact

Voor statische hosting volstaan index.html, about.html, contact.html, styles.css, logo.svg, photos.js, app.js, assets en licenties. Controleer vooraf de contactgegevens. Als er geen maildienst is, blijft het bericht ingevuld en krijgt de bezoeker een link om zelf te verzenden.

Start voor een lokale test python server.py en open http://127.0.0.1:4173/ in de browser. De meegeleverde Python-server is een lokale testserver. Voor automatische verzending moet de host een POST naar api/contact verwerken en pas na aanvaarding door de mailserver een succesvolle JSON-respons met ok op true geven. Het voorbeeld gebruikt SMTP_HOST, SMTP_USER, SMTP_PASSWORD en SMTP_FROM als omgevingsvariabelen met STARTTLS. SMTP_PORT is standaard 587. CONTACT_TO is standaard info@jorenvanutterbeeck.be. Bewaar wachtwoorden alleen op de server. Gebruik voor productie een geschikte webserver met HTTPS en begrenzing van het aantal aanvragen.
