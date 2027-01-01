# Eigene Website mit GitHub Pages

[English](PAGES.md) · [Entwicklung](ENTWICKLUNG.md) · [Workflow](../.github/workflows/pages.yml)

Verwende ein **Projekt-Repository** mit einem einfachen Namen wie `plus-one`. Der Pfad unter der Domain ist Teil der Speicheradresse. Für ein Repository namens `mein-set` lautet der Pfad `/mein-set/`. Die Domainwurzel allein ist für diese Ausgabe ungeeignet.

## Lokal prüfen

1. Verwende Node.js 24.19.0. Führe im Projektordner `npm ci --no-audit --no-fund --ignore-scripts`, `npm run build` und `npm test` aus. Der Zielordner `ausgabe/` muss vor dem Bau frei sein.
2. Teste den gewünschten Pfad über `node tools/server.mjs ausgabe --pfad /mein-set/`. Öffne die angezeigte Adresse mit dem Schrägstrich am Ende. Höre eine Platte vor. Wechsle den Raum und kehre ins Menü zurück.
3. Behalte `media/`, die versteckten Dateien und `.github/workflows/pages.yml` beim Kopieren bei. Der Workflow benötigt den vollständigen Quellbaum. Die fertige Website enthält nur die Dateien aus `ausgabe/`. Eigene Spielstände, Geheimnisse und neue Beiträge ohne Freigabe bleiben privat.

## Nach der Freigabe

Prüfe zuerst die [Medienbedingungen](MEDIEN.md) und die [Musiknachweise](MUSIK.md). Auch das öffentliche Quell-Repository enthält die vollständigen Medien. Eine kostenlose Website braucht die passende Erlaubnis zur Weitergabe.

1. Wähle im freigegebenen GitHub-Projekt unter **Settings → Pages → Build and deployment → Source** den Eintrag **GitHub Actions**. Verwende `main` für die Veröffentlichung.
2. Unter **Actions → +One Pages → Run workflow** kannst du zuerst einen Prüflauf ohne Veröffentlichung starten. Auch Pull Requests und Änderungen an `main` führen nur den Test aus.
3. Nur für eine geprüfte Fassung auf `main` die Option **Publish this verified main revision to GitHub Pages** aktivieren. Der zweite Auftrag übernimmt ausschließlich die erfolgreich geprüfte Website. Die Adresse steht unter **Deployments → github-pages**.
4. Prüfe online den Story-Einstieg, freies Spiel, Vorhören, den zweiten Raum und F8. Teste Deutsch und Englisch. Ein Wechsel der Adresse erfordert gegebenenfalls den Export vor dem Umzug.
5. Für einen Rückweg stelle den letzten geprüften Quellstand als neue Änderung auf `main` wieder her, prüfe ihn erneut und starte den manuellen Workflow.

Das Spiel prüft seine eigene Grenze von weniger als 950.000.000 Byte. Prüfe vor dem Start auch [GitHubs Größen- und Transfergrenzen](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) und den [Ablauf für eigene Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
