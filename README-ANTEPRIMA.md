# DreamLogs | Anteprima mobile 1.6.0
Questa è una versione sperimentale, indipendente da DreamLogs stabile 1.5.2.
Non contiene dati personali né movimenti dimostrativi precaricati.

## Prova e pubblicazione
- Per provare su un computer, estrarre l'archivio e avviare un server HTTP locale nella cartella estratta (ad esempio `python -m http.server 8000`); aprire localhost:8000. Non usare file:// per verificare il Service Worker.
- Pubblicare eventualmente sotto un percorso **separato** (es. /anteprima/) con HTTPS, senza modificare /dipendenti/ né il redirect radice.
- La chiave locale e la cache della versione sperimentale sono deliberatamente separate da quelle stabili. Non sono sincronizzate; per provare il proprio storico esportare un JSON dalla stabile e ripristinarlo nella sola anteprima. I due archivi poi evolvono indipendentemente.
- Su iPhone si può aggiungere la versione sperimentale alla Home dopo la pubblicazione, senza rimuovere l'app stabile.
- Il modello contabile e le tariffe sono quelli della versione stabile, identici byte per byte; il formato backup resta compatibile.
- Il riconoscimento foto locale mantiene gli asset italiani e non invia immagini a server.
- Le schermate di anteprima utilizzano esclusivamente dati fittizi.
