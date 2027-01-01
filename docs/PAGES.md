# Your own site on GitHub Pages

[Deutsch](PAGES.de.md) · [Development](DEVELOPMENT.md) · [Workflow](../.github/workflows/pages.yml)

Use a **project repository** with a simple name such as `plus-one`. Its URL path is part of the save location. A repository named `my-set` uses `/my-set/`. This version requires a path below the domain root.

## Check locally

1. Use Node.js 24.19.0. In the project folder run `npm ci --no-audit --no-fund --ignore-scripts`, `npm run build` and `npm test`. The output directory `ausgabe/` must be new.
2. Try your project path with `node tools/server.mjs ausgabe --pfad /my-set/`. Open the address with the trailing slash. Preview a record, change rooms and return to the menu.
3. Keep `media/`, all dotfiles and `.github/workflows/pages.yml` with the source. The workflow needs the entire source tree. Only files in `ausgabe/` go to the deployed site. Keep personal saves, credentials and uncleared contributions private.

## Once cleared for publication

Review [media terms](MEDIA.md) and [music credits](MUSIC.md) first. The public source repository also contains the full media. A free site still requires permission to redistribute them.

1. In the cleared GitHub project choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Use `main` for publication.
2. Under **Actions → +One Pages → Run workflow**, first run with publication unchecked. Pull requests and pushes to `main` also run checks only.
3. For an approved revision on `main` select **Publish this verified main revision to GitHub Pages**. The second job deploys only the tested site. Its URL appears under **Deployments → github-pages**.
4. Check the story introduction, free play, record previews, a second room and F8 online. Try German and English. Export your profile before moving to a different address.
5. To roll back, restore a known good revision as a new change on `main`, test it and run the manual workflow again.

The build enforces a site size below 950,000,000 bytes. Also check [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and [the documentation for custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
